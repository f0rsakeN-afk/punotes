import { describe, expect, test } from "bun:test";

import {
  checkOriginHeaders,
  isAllowedOrigin,
  normalizeOrigin,
} from "@/lib/originRules";

const env = process.env as Record<string, string | undefined>;

function headers(entries: Record<string, string>) {
  const map = new Map(
    Object.entries(entries).map(([key, value]) => [key.toLowerCase(), value])
  );
  return {
    get(name: string) {
      return map.get(name.toLowerCase()) ?? null;
    },
  };
}

describe("origin normalization", () => {
  test("normalizes scheme, host case, and default port", () => {
    expect(normalizeOrigin("HTTPS://PuNotes.Vercel.App:443/path?x=1")).toBe(
      "https://punotes.vercel.app"
    );
    expect(normalizeOrigin("http://localhost:3000/notes")).toBe(
      "http://localhost:3000"
    );
  });

  test("returns null for empty or malformed values", () => {
    expect(normalizeOrigin(null)).toBeNull();
    expect(normalizeOrigin(undefined)).toBeNull();
    expect(normalizeOrigin("")).toBeNull();
    expect(normalizeOrigin("not a url")).toBeNull();
  });
});

describe("isAllowedOrigin", () => {
  test("allows production domains regardless of path", () => {
    expect(isAllowedOrigin("https://notes.nareshrajbanshi.com.np")).toBe(true);
    expect(isAllowedOrigin("https://notes.nareshrajbanshi.com.np/about")).toBe(
      true
    );
    expect(isAllowedOrigin("https://punotes.vercel.app")).toBe(true);
    expect(isAllowedOrigin("https://nareshrajbanshi.com.np/about")).toBe(true);
  });

  test("rejects unrelated and lookalike domains", () => {
    expect(isAllowedOrigin("https://punotes.vercel.app.evil.test")).toBe(false);
    expect(isAllowedOrigin("https://evil.test")).toBe(false);
    expect(isAllowedOrigin("http://punotes.vercel.app")).toBe(false);
    expect(isAllowedOrigin("https://punotes.vercel.app@evil.test")).toBe(false);
  });

  test("allows localhost only outside production", () => {
    const original = env.NODE_ENV;
    try {
      env.NODE_ENV = "development";
      expect(isAllowedOrigin("http://localhost:3000")).toBe(true);
      expect(isAllowedOrigin("http://127.0.0.1:3000")).toBe(true);
      expect(isAllowedOrigin("http://[::1]:3000")).toBe(true);
      expect(isAllowedOrigin("ftp://localhost:3000")).toBe(false);

      env.NODE_ENV = "production";
      expect(isAllowedOrigin("http://localhost:3000")).toBe(false);
      expect(isAllowedOrigin("https://punotes.vercel.app")).toBe(true);
    } finally {
      env.NODE_ENV = original;
    }
  });
});

describe("checkOriginHeaders", () => {
  const allowedOrigin = "https://punotes.vercel.app";

  test("rejects cross-site browser requests immediately", () => {
    expect(
      checkOriginHeaders(
        headers({
          "sec-fetch-site": "cross-site",
          origin: allowedOrigin,
        })
      )
    ).toBe("cross-site request rejected");
  });

  test("requires an origin or referer for mutations", () => {
    expect(checkOriginHeaders(headers({}))).toBe("missing origin");
    expect(checkOriginHeaders(headers({ origin: "" }))).toBe("missing origin");
  });

  test("validates origin and referer independently", () => {
    expect(checkOriginHeaders(headers({ origin: allowedOrigin }))).toBeNull();
    expect(
      checkOriginHeaders(headers({ referer: `${allowedOrigin}/pdfs` }))
    ).toBeNull();
    expect(checkOriginHeaders(headers({ origin: "not-a-url" }))).toBe(
      "malformed origin"
    );
    expect(
      checkOriginHeaders(headers({ origin: "https://evil.test" }))
    ).toBe("invalid origin");
    expect(
      checkOriginHeaders(headers({ referer: "https://evil.test/page" }))
    ).toBe("invalid referer");
  });

  test("rejects mismatched double-submit CSRF tokens", () => {
    expect(
      checkOriginHeaders(
        headers({
          origin: allowedOrigin,
          "x-csrf-token": "token-a",
          cookie: "session=abc; csrf_token=token-b",
        })
      )
    ).toBe("token mismatch");
    expect(
      checkOriginHeaders(
        headers({
          origin: allowedOrigin,
          "x-csrf-token": "token-a",
          cookie: "csrf_token=token-a",
        })
      )
    ).toBeNull();
  });

  test("allows missing origin only when explicitly enabled in development", () => {
    const originalEnv = env.NODE_ENV;
    const originalAllow = process.env.ALLOW_MISSING_ORIGIN;
    try {
      env.NODE_ENV = "development";
      process.env.ALLOW_MISSING_ORIGIN = "true";
      expect(checkOriginHeaders(headers({}))).toBeNull();

      env.NODE_ENV = "production";
      expect(checkOriginHeaders(headers({}))).toBe("missing origin");
    } finally {
      env.NODE_ENV = originalEnv;
      if (originalAllow === undefined) {
        delete process.env.ALLOW_MISSING_ORIGIN;
      } else {
        process.env.ALLOW_MISSING_ORIGIN = originalAllow;
      }
    }
  });
});
