import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCachedOrSet, buildCacheKey } from "@/lib/cache";
import { rateLimiters } from "@/lib/rateLimit";

const CACHE_TTL = 86400; // 1 day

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
    const data = await getCachedOrSet(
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
          orderBy: { createdAt: "asc" },
        });
      },
      { expire: CACHE_TTL }
    );

    return NextResponse.json(data, {
      status: 200,
      headers: { "X-Cache": cacheStatus, "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" },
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
