import { getRedis } from "./redis";
import {
  buildRateLimitKey,
  getClientIdentifier,
} from "./rateLimitKey";

export { getClientIdentifier };
export { getClientIp } from "./rateLimitKey";

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
}

export interface RateLimitResult {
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
  config: RateLimitConfig,
  bucket = "default"
): Promise<RateLimitResult> {
  // Namespacing by bucket prevents two endpoints with equal limits from
  // sharing counters (e.g. a strict login limiter and a strict upload limiter).
  const key = buildRateLimitKey(bucket, identifier);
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

export function createRateLimiter(
  windowMs: number,
  maxRequests: number,
  bucket: string
) {
  return async (
    request: Request
  ): Promise<{ success: boolean; remaining: number; reset: number }> => {
    const identifier = getClientIdentifier(request);
    return slidingWindowRateLimit(identifier, { windowMs, maxRequests }, bucket);
  };
}

export function createUserRateLimiter(
  windowMs: number,
  maxRequests: number,
  bucket: string
) {
  return async (userId: string): Promise<RateLimitResult> => {
    return slidingWindowRateLimit(`user:${userId}`, { windowMs, maxRequests }, bucket);
  };
}

// Pre-configured rate limiters for different use cases. Each bucket is
// namespaced so limits never bleed between endpoints.
export const rateLimiters = {
  // Strict: 10 requests per minute (for sensitive endpoints)
  strict: createRateLimiter(60 * 1000, 10, "strict"),

  // Standard: 30 requests per minute (for general API endpoints)
  standard: createRateLimiter(60 * 1000, 30, "standard"),

  // Lenient: 60 requests per minute (for search/filtering)
  lenient: createRateLimiter(60 * 1000, 60, "lenient"),

  // Webhook: 100 requests per minute (for webhooks/callbacks)
  webhook: createRateLimiter(60 * 1000, 100, "webhook"),

  // Upload auth: short-lived ImageKit signatures are cheap to mint, so keep
  // the ceiling low per IP; `/api/upload-auth` also enforces a per-user limit.
  upload: createRateLimiter(60 * 1000, 10, "upload"),

  // Per-user upload signatures: 6 per 5 minutes.
  uploadUser: createUserRateLimiter(5 * 60 * 1000, 6, "upload-user"),

  // Read-only admin/statistics endpoints.
  stats: createRateLimiter(60 * 1000, 60, "stats"),

  // Audit log pagination/search.
  audit: createRateLimiter(60 * 1000, 60, "audit"),

  // Admin user directory pagination/search.
  adminUsers: createRateLimiter(60 * 1000, 60, "admin-users"),

  // Account metadata.
  me: createRateLimiter(60 * 1000, 60, "me"),

  // Report exports.
  reports: createRateLimiter(60 * 1000, 20, "reports"),

  // Public resource requests: 10 per 10 minutes per IP.
  requests: createRateLimiter(10 * 60 * 1000, 10, "requests"),

  // Lightweight interaction events: 120 per minute per IP.
  events: createRateLimiter(60 * 1000, 120, "events"),
};
