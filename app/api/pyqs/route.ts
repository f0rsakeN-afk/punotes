import prisma from "@/lib/prisma";
import { pyqSchema } from "@/schema/upload";
import { getSessionIdentity } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { cacheGet, cacheSet } from "@/lib/cache";
import { rateLimiters } from "@/lib/rateLimit";
import { treeifyError } from "zod";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import {
  CONTENT_CACHE_KEYS,
  invalidatePyqContent,
} from "@/lib/contentCache";
import { attachPublicContributors } from "@/lib/publicLinks";

const CACHE_KEY = CONTENT_CACHE_KEYS.pyqsAll;
const CACHE_TTL = 86400; // 1 day
// Base rows are Redis-cached for a day, but public payloads also include
// contributor profiles, so keep edge/browser cache short for freshness.
const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};

interface PublicPyqRow {
  id: string;
  semester: string;
  year: string;
  branch: string;
  fileSize: string;
  url: string;
  createdAt: string | Date;
}

function pickPublicPyqRow(row: Record<string, unknown>): PublicPyqRow | null {
  if (
    typeof row.id !== "string" ||
    typeof row.semester !== "string" ||
    typeof row.year !== "string" ||
    typeof row.branch !== "string" ||
    typeof row.fileSize !== "string" ||
    typeof row.url !== "string" ||
    (typeof row.createdAt !== "string" && !(row.createdAt instanceof Date))
  ) {
    return null;
  }
  return {
    id: row.id,
    semester: row.semester,
    year: row.year,
    branch: row.branch,
    fileSize: row.fileSize,
    url: row.url,
    createdAt: row.createdAt,
  };
}

export async function GET() {
  try {
    const cached = await cacheGet<unknown>(CACHE_KEY);
    if (Array.isArray(cached)) {
      const rows = cached
        .map((row) =>
          row && typeof row === "object"
            ? pickPublicPyqRow(row as Record<string, unknown>)
            : null
        )
        .filter((row): row is PublicPyqRow => row !== null);
      // Attach contributors after cache read so base rows stay cacheable and
      // profile updates take effect without rewriting content caches.
      const data = await attachPublicContributors("PYQ", rows);
      return NextResponse.json(data, {
        status: 200,
        headers: { "X-Cache": "HIT", ...CACHE_HEADERS },
      });
    }

    const rows = await prisma.pYQ.findMany({
      select: {
        id: true,
        semester: true,
        year: true,
        branch: true,
        fileSize: true,
        url: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    });

    await cacheSet(CACHE_KEY, rows, { expire: CACHE_TTL });

    const data = await attachPublicContributors("PYQ", rows);
    return NextResponse.json(data, {
      status: 200,
      headers: { "X-Cache": "MISS", ...CACHE_HEADERS },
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

    const parsed = pyqSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: ERROR_MESSAGES.VALIDATION_ERROR,
          details: treeifyError(parsed.error),
        },
        { status: 400 },
      );
    }

    const saved = await prisma.pYQ.create({ data: parsed.data });

    await invalidatePyqContent();

    return NextResponse.json(
      {
        message: "PYQs added successfully.",
        data: saved,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("PYQ upload error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 },
    );
  }
}
