import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCachedOrSet, buildCacheKey } from "@/lib/cache";
import { rateLimiters } from "@/lib/rateLimit";
import { attachPublicContributors } from "@/lib/publicLinks";

const CACHE_TTL = 86400; // 1 day

interface PublicNoteRow {
  id: string;
  name: string;
  subject: string;
  fileSize: string;
  url: string;
  createdAt: string | Date;
  semester: string;
  branch: string;
}

function pickPublicNoteRow(row: unknown): PublicNoteRow | null {
  if (!row || typeof row !== "object") return null;
  const record = row as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    typeof record.subject !== "string" ||
    typeof record.fileSize !== "string" ||
    typeof record.url !== "string" ||
    typeof record.semester !== "string" ||
    typeof record.branch !== "string" ||
    (typeof record.createdAt !== "string" && !(record.createdAt instanceof Date))
  ) {
    return null;
  }
  return {
    id: record.id,
    name: record.name,
    subject: record.subject,
    fileSize: record.fileSize,
    url: record.url,
    createdAt: record.createdAt,
    semester: record.semester,
    branch: record.branch,
  };
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ semester: string; branch: string }> },
) {
  // Rate limit before any heavy work (fail-closed)
  const rl = await rateLimiters.lenient(req);
  if (!rl.success) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });
  }
  try {
    const { branch: rawBranch, semester } = await params;
    let decodedBranch: string;
    try {
      decodedBranch = decodeURIComponent(rawBranch);
    } catch {
      return NextResponse.json({ error: "Invalid branch" }, { status: 400 });
    }
    const branch = decodedBranch.replace(/-/g, " ");
    const safeSemester = semester.trim().slice(0, 20);

    const cacheKey = buildCacheKey("pdfs", branch, safeSemester);

    let cacheStatus = "HIT";
    const cachedRows = await getCachedOrSet<unknown>(
      cacheKey,
      async () => {
        cacheStatus = "MISS";
        return prisma.notes.findMany({
          where: {
            branch: {
              contains: branch,
              mode: "insensitive",
            },
            semester: safeSemester,
          },
          select: {
            id: true,
            name: true,
            subject: true,
            fileSize: true,
            url: true,
            createdAt: true,
            semester: true,
            branch: true,
          },
          orderBy: { createdAt: "asc" },
        });
      },
      { expire: CACHE_TTL }
    );
    const rows = (Array.isArray(cachedRows) ? cachedRows : [])
      .map(pickPublicNoteRow)
      .filter((row): row is PublicNoteRow => row !== null);
    // Attach contributors after cache read so base rows stay cacheable and
    // profile updates take effect without rewriting content caches.
    const data = await attachPublicContributors("NOTES", rows);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "X-Cache": cacheStatus,
        // Base rows stay Redis-cached for a day; contributor profiles make the
        // response more dynamic, so keep edge/browser cache short.
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("Error in /api/pdfs:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch data.",
      },
      { status: 500 },
    );
  }
}
