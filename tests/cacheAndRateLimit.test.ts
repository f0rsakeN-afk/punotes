import { describe, expect, test } from "bun:test";

import { buildCacheKey } from "@/lib/cacheKey";
import {
  buildRateLimitKey,
  getClientIdentifier,
  getClientIp,
} from "@/lib/rateLimitKey";

describe("buildCacheKey", () => {
  test("builds normalized, namespaced keys", () => {
    expect(buildCacheKey("pdfs", " Computer Engineering ", "3")).toBe(
      "pdfs:computer engineering:3"
    );
    expect(buildCacheKey("search:query", "  DSA ")).toBe("search:query:dsa");
    expect(buildCacheKey("favorites", "USER123")).toBe("favorites:user123");
  });

  test("keeps similar inputs in distinct namespaces", () => {
    expect(buildCacheKey("notes", "a", "b")).not.toBe(
      buildCacheKey("notes", "ab")
    );
    expect(buildCacheKey("stats", "about")).not.toBe(
      buildCacheKey("analytics", "about")
    );
  });
});

describe("rate limit keys", () => {
  test("namespaces identical identifiers by endpoint bucket", () => {
    expect(buildRateLimitKey("strict", "ip:abc")).toBe(
      "ratelimit:strict:ip:abc"
    );
    expect(buildRateLimitKey("strict", "ip:abc")).not.toBe(
      buildRateLimitKey("lenient", "ip:abc")
    );
  });

  test("uses user-scoped identifiers independently from IPs", () => {
    expect(buildRateLimitKey("upload-user", "user:u1")).not.toBe(
      buildRateLimitKey("upload-user", "ip:abc")
    );
  });
});

describe("client IP and identifier", () => {
  test("prefers x-real-ip, then the first forwarded IP, then unknown", () => {
    const realIp = new Request("http://localhost/api", {
      headers: {
        "x-real-ip": "203.0.113.9",
        "x-forwarded-for": "198.51.100.4, 10.0.0.1",
      },
    });
    expect(getClientIp(realIp)).toBe("203.0.113.9");

    const forwarded = new Request("http://localhost/api", {
      headers: { "x-forwarded-for": " 198.51.100.4 , 10.0.0.1" },
    });
    expect(getClientIp(forwarded)).toBe("198.51.100.4");

    expect(getClientIp(new Request("http://localhost/api"))).toBe("unknown");
  });

  test("hashes IPs deterministically without storing the raw address", () => {
    const request = new Request("http://localhost/api", {
      headers: { "x-forwarded-for": "203.0.113.9" },
    });
    const id = getClientIdentifier(request);
    expect(id).toMatch(/^ip:[a-f0-9]{24}$/);
    expect(id).not.toContain("203.0.113.9");
    expect(id).toBe(getClientIdentifier(request));

    const other = new Request("http://localhost/api", {
      headers: { "x-forwarded-for": "203.0.113.10" },
    });
    expect(getClientIdentifier(other)).not.toBe(id);
  });
});
