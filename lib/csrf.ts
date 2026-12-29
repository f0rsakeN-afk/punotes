import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { checkOriginHeaders, isAllowedOrigin, normalizeOrigin } from "@/lib/originRules";

export { isAllowedOrigin, normalizeOrigin };

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

/**
 * Validate CSRF for Server Actions (uses headers() API).
 */
export async function validateCsrfForAction(): Promise<void> {
  const hdrs = await headers();
  const reason = checkOriginHeaders(hdrs);
  if (reason) {
    throw new Error(`CSRF validation failed: ${reason}`);
  }

  const csrfToken = hdrs.get("x-csrf-token");
  const cookieToken = hdrs.get("cookie")?.match(/(?:^|;\s*)csrf_token=([^;]+)/)?.[1];
  if (csrfToken && cookieToken && !safeEqual(csrfToken, cookieToken)) {
    throw new Error("CSRF validation failed: token mismatch");
  }
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF protection for API route handlers.
 * Validates Origin/Referer/Sec-Fetch-Site headers for state-changing requests.
 */
export function validateCsrf(request: NextRequest): NextResponse | null {
  if (SAFE_METHODS.has(request.method)) {
    return null;
  }

  const reason = checkOriginHeaders(request.headers);
  if (!reason) return null;

  return NextResponse.json(
    { error: `CSRF validation failed: ${reason}` },
    { status: 403 }
  );
}
