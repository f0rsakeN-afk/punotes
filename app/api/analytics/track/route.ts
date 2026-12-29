import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { headers } from "next/headers";
import crypto from "crypto";
import {
  getClientIp,
  rateLimiters,
} from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { z } from "zod";
import { readLimitedJson } from "@/lib/requestLimits";
import { getSessionIdentity } from "@/lib/auth";

const TRACK_BODY_LIMIT = 4 * 1024;

function normalizePath(raw: string): string | null {
  const value = raw.trim();
  if (!value.startsWith("/")) return null;
  if (/[<>\\"\u0000-\u001f]/.test(value)) return null;
  // Drop query strings/fragments so tokens or search terms are never persisted.
  const withoutQuery = value.split(/[?#]/, 1)[0];
  if (withoutQuery.includes("..")) return null;
  return withoutQuery.slice(0, 200) || "/";
}

function normalizeReferrer(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    // Strip query/hash; keep origin + pathname only.
    return `${url.origin}${url.pathname}`.slice(0, 500);
  } catch {
    return null;
  }
}

const analyticsSchema = z.object({
  path: z.string().max(500),
  referrer: z.string().max(500).optional(),
});

export async function POST(req: Request) {
  try {
    const rateLimit = await rateLimiters.lenient(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429 }
      );
    }

    const bodyResult = await readLimitedJson(req, TRACK_BODY_LIMIT);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = analyticsSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid tracking payload" }, { status: 400 });
    }

    const path = normalizePath(parsed.data.path);
    if (!path) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }
    const referrer = normalizeReferrer(parsed.data.referrer);

    // A predictable fallback salt undermines HMAC-based IP privacy. Without a
    // configured salt in production we skip persistence instead of hashing
    // with a guessable default.
    const salt = process.env.ANALYTICS_SALT;
    if (!salt) {
      if (process.env.NODE_ENV === "production") {
        console.error("[analytics/track] ANALYTICS_SALT missing; skipping visit");
        return NextResponse.json({ success: true, skipped: true });
      }
    }
    const effectiveSalt = salt || "dev-only-analytics-salt";

    const session = await getSessionIdentity();
    const headerList = await headers();
    const userAgent = (headerList.get("user-agent") || "unknown").slice(0, 500);

    const ipSource = getClientIp(req as unknown as Request);
    const ip = (
      ipSource && ipSource !== "unknown"
        ? ipSource
        : (headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            headerList.get("x-real-ip") ||
            "unknown")
    ).trim();

    const hashedIp = crypto
      .createHmac("sha256", effectiveSalt)
      .update(ip)
      .digest("hex");

    const userId = session && !session.blocked ? session.dbUser?.id ?? null : null;

    // Fire and forget for performance.
    prisma.visit
      .create({
        data: {
          path,
          referrer,
          userAgent,
          ip: hashedIp,
          userId,
        },
      })
      .catch((err) => console.error("Visit tracking error:", sanitizeError(err)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Analytics track error:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}
