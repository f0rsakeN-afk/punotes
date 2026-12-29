import { createHash } from "crypto";

/** Namespace a rate-limit identifier by endpoint bucket. */
export function buildRateLimitKey(bucket: string, identifier: string): string {
  return `ratelimit:${bucket}:${identifier}`;
}

export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip");
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    realIp || (forwarded ? forwarded.split(",")[0].trim() : "") || "unknown"
  ).trim();
}

/**
 * Get client identifier for rate limiting.
 * Uses trusted headers with a one-way hash so Redis never stores raw IPs.
 */
export function getClientIdentifier(request: Request): string {
  const ipRaw = getClientIp(request);
  const hashed = createHash("sha256").update(ipRaw).digest("hex").slice(0, 24);
  return `ip:${hashed}`;
}
