import prisma from "@/lib/prisma";
import { syllabusSchema } from "@/schema/upload";
import { getSessionIdentity } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { cacheGet, cacheSet } from "@/lib/cache";
import { rateLimiters } from "@/lib/rateLimit";
import { treeifyError } from "zod";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { invalidateSyllabusContent } from "@/lib/contentCache";

const CACHE_KEY = "syllabus:all";
const CACHE_TTL = 86400; // 1 day

export async function GET() {
  try {
    const cached = await cacheGet<unknown>(CACHE_KEY);
    if (cached) {
      return NextResponse.json(cached, {
        status: 200,
        headers: { "X-Cache": "HIT", "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" },
      });
    }

    const data = await prisma.syllabus.findMany({
      orderBy: { createdAt: "asc" },
    });

    await cacheSet(CACHE_KEY, data, { expire: CACHE_TTL });

    return NextResponse.json(data, {
      status: 200,
      headers: { "X-Cache": "MISS", "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" },
    });
  } catch {
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.strict(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json(
        { message: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401 },
      );
    }
    if (session.blocked || session.dbUser?.role !== "ADMIN") {
      return NextResponse.json(
        { message: ERROR_MESSAGES.FORBIDDEN },
        { status: 403 },
      );
    }

    const bodyResult = await readLimitedJson(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = syllabusSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: ERROR_MESSAGES.VALIDATION_ERROR,
          details: treeifyError(parsed.error),
        },
        { status: 400 },
      );
    }

    const saved = await prisma.syllabus.create({ data: parsed.data });

    await invalidateSyllabusContent();

    return NextResponse.json(
      {
        message: "Syllabus added successfully.",
        data: saved,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Syllabus upload error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 },
    );
  }
}
