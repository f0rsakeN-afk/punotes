import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { pruneExpiredData, RETENTION_POLICY } from "@/lib/retention";

const NO_STORE = { "Cache-Control": "private, no-store" };

export const dynamic = "force-dynamic";

function secretsMatch(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Daily retention job for Vercel Cron (see vercel.json).
 * Requires `Authorization: Bearer <CRON_SECRET>` and fails closed when the
 * secret is not configured.
 */
export async function GET(req: NextRequest) {
  try {
    const rateLimit = await rateLimiters.webhook(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        {
          status: 429,
          headers: {
            ...NO_STORE,
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(rateLimit.reset),
          },
        }
      );
    }

    const expectedSecret = process.env.CRON_SECRET;
    if (!expectedSecret) {
      return NextResponse.json(
        { error: "Retention cleanup is not configured" },
        { status: 503, headers: NO_STORE }
      );
    }

    const authHeader = req.headers.get("authorization") ?? "";
    const providedSecret = authHeader.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : "";
    if (!providedSecret || !secretsMatch(providedSecret, expectedSecret)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: NO_STORE }
      );
    }

    const result = await pruneExpiredData();
    return NextResponse.json(
      {
        ok: true,
        policy: {
          usageEventDays: RETENTION_POLICY.usageEventDays,
          resolvedRequestDays: RETENTION_POLICY.resolvedRequestDays,
        },
        ...result,
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Retention cleanup error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE }
    );
  }
}
