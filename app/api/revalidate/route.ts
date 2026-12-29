import { timingSafeEqual } from "crypto";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { z } from "zod";

const revalidateSchema = z.object({
  secret: z.string().min(1).max(512),
  path: z
    .string()
    .min(1)
    .max(200)
    .refine(
      (p) =>
        p.startsWith("/") &&
        !p.includes("..") &&
        !p.includes("\\") &&
        !p.startsWith("/_next") &&
        p !== "/api" &&
        !p.startsWith("/api/"),
      "Invalid path"
    ),
});

function secretsMatch(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(providedBuf, expectedBuf);
}

export async function POST(request: NextRequest) {
  try {
    const csrfError = validateCsrf(request);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.webhook(request);
    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: ERROR_MESSAGES.RATE_LIMITED,
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(rateLimit.reset),
          },
        }
      );
    }

    const bodyResult = await readLimitedJson(request);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = revalidateSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }
    const { secret, path } = parsed.data;

    const expectedSecret = process.env.REVALIDATE_SECRET;
    if (!expectedSecret) {
      return NextResponse.json(
        { error: "Revalidation is not configured" },
        { status: 503 }
      );
    }

    if (!secretsMatch(secret, expectedSecret)) {
      return NextResponse.json(
        { error: "Invalid revalidate secret" },
        { status: 401 }
      );
    }

    revalidatePath(path);

    return NextResponse.json({
      revalidated: true,
      path,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Revalidate error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 }
    );
  }
}
