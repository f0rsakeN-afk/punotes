const ALLOWED_ORIGINS = [
  "https://notes.nareshrajbanshi.com.np",
  "https://punotes.vercel.app",
  "https://nareshrajbanshi.com.np",
];

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

function isProduction() {
  return process.env.NODE_ENV === "production";
}

/** Normalize an Origin/URL-like string to its `scheme://host` origin. */
export function normalizeOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin.toLowerCase();
  } catch {
    return null;
  }
}

function isLocalOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      LOCAL_HOSTNAMES.has(url.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

/**
 * Single source of truth for allowed origin/referer origins. Shared by the
 * proxy middleware and per-route / Server Action CSRF validators so both
 * enforce identical localhost, protocol, and normalization rules.
 */
export function isAllowedOrigin(origin: string | null | undefined): boolean {
  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;

  if (!isProduction() && isLocalOrigin(normalized)) {
    return true;
  }

  return ALLOWED_ORIGINS.includes(normalized);
}

interface OriginHeaders {
  get(name: string): string | null;
}

/**
 * Validate a mutation request's origin signals.
 * Returns null when valid, otherwise a human-readable reason.
 */
export function checkOriginHeaders(source: OriginHeaders): string | null {
  const secFetchSite = source.get("sec-fetch-site");
  if (secFetchSite && secFetchSite.toLowerCase() === "cross-site") {
    return "cross-site request rejected";
  }

  const origin = source.get("origin");
  const referer = source.get("referer");

  if (!origin && !referer) {
    if (
      process.env.ALLOW_MISSING_ORIGIN === "true" &&
      process.env.NODE_ENV === "development"
    ) {
      return null;
    }
    return "missing origin";
  }

  if (origin !== null) {
    if (!normalizeOrigin(origin)) return "malformed origin";
    if (!isAllowedOrigin(origin)) return "invalid origin";
  }

  if (referer !== null) {
    const refererOrigin = normalizeOrigin(referer);
    if (!refererOrigin) return "malformed referer";
    if (!isAllowedOrigin(refererOrigin)) return "invalid referer";
  }

  const csrfToken = source.get("x-csrf-token");
  const cookieToken = source.get("cookie")?.match(/(?:^|;\s*)csrf_token=([^;]+)/)?.[1];
  if (csrfToken && cookieToken && csrfToken !== cookieToken) {
    return "token mismatch";
  }

  return null;
}
