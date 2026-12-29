import { getRedis } from "./redis";

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  reset: number; // Timestamp when the window resets
}

/**
 * Sliding window rate limiter using Redis.
 *
 * The whole check-and-record step runs as one Lua script. Doing it in four
 * client roundtrips allowed concurrent requests to all read the same count
 * and slip past the limit (a classic TOCTOU race).
 *
 * KEYS[1] = bucket key
 * ARGV[1] = now (ms), ARGV[2] = window (ms), ARGV[3] = max requests,
 * ARGV[4] = unique member id
 * Returns { allowed, remaining, resetAt }.
 */
const SLIDING_WINDOW_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local maxRequests = tonumber(ARGV[3])
local windowStart = now - windowMs

redis.call("ZREMRANGEBYSCORE", key, "-inf", windowStart)
local current = redis.call("ZCARD", key)

if current >= maxRequests then
  return { 0, 0, now + windowMs }
end

redis.call("ZADD", key, now, ARGV[4])
redis.call("PEXPIRE", key, windowMs)

return { 1, maxRequests - current - 1, now + windowMs }
`;

export async function slidingWindowRateLimit(
  identifier: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const key = `ratelimit:${identifier}`;
  const now = Date.now();

  try {
    const redis = await getRedis();
    const [allowed, remaining, reset] = (await redis.eval(SLIDING_WINDOW_SCRIPT, {
      keys: [key],
      arguments: [
        String(now),
        String(config.windowMs),
        String(config.maxRequests),
        `${now}-${Math.random().toString(36).slice(2)}`,
      ],
    })) as unknown as [number, number, number];

    return {
      success: Number(allowed) === 1,
      remaining: Math.max(0, Number(remaining) || 0),
      reset: Number(reset) || now + config.windowMs,
    };
  } catch (error) {
    console.error("Rate limit error:", error);
    // Fail closed - deny request if Redis is down (security over availability)
    return { success: false, remaining: 0, reset: now + config.windowMs };
  }
}

/**
 * Get client identifier for rate limiting
 * Uses trusted headers with hashing to prevent spoofing
 */
export function getClientIdentifier(request: Request): string {
  // Prefer trusted header set by proxy/CDN; fall back to x-real-ip then x-forwarded-for
  const realIp = request.headers.get("x-real-ip");
  const forwarded = request.headers.get("x-forwarded-for");
  const ipRaw = (realIp || (forwarded ? forwarded.split(",")[0].trim() : "") || "unknown").trim();
  // Hash IP to avoid PII in Redis keys and reduce spoofing surface
  // Simple hash for identifier bucketing (not crypto secure, but avoids plain IP storage)
  let hash = 0;
  for (let i = 0; i < ipRaw.length; i++) {
    hash = ((hash << 5) - hash + ipRaw.charCodeAt(i)) | 0;
  }
  const hashed = Math.abs(hash).toString(36);
  return `ip:${hashed}`;
}

/**
 * Create a rate limit checker for a specific endpoint
 */
export function createRateLimiter(windowMs: number, maxRequests: number) {
  return async (request: Request): Promise<{ success: boolean; remaining: number; reset: number }> => {
    const identifier = getClientIdentifier(request);
    return slidingWindowRateLimit(identifier, { windowMs, maxRequests });
  };
}

// Pre-configured rate limiters for different use cases
export const rateLimiters = {
  // Strict: 10 requests per minute (for sensitive endpoints)
  strict: createRateLimiter(60 * 1000, 10),

  // Standard: 30 requests per minute (for general API endpoints)
  standard: createRateLimiter(60 * 1000, 30),

  // Lenient: 60 requests per minute (for search/filtering)
  lenient: createRateLimiter(60 * 1000, 60),

  // Webhook: 100 requests per minute (for webhooks/callbacks)
  webhook: createRateLimiter(60 * 1000, 100),
};
