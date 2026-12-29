import { NextResponse } from "next/server";
import { getCachedOrSet } from "@/lib/cache";
import { fetchAboutStatsData } from "@/lib/stats";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";

const STATS_CACHE_KEY = "stats:about";
const STATS_CACHE_TTL = 3600; // 1 hour

export async function GET(req: Request) {
  try {
    const rateLimit = await rateLimiters.stats(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(rateLimit.reset),
          },
        }
      );
    }

    let cacheStatus = "HIT";
    const stats = await getCachedOrSet(
      STATS_CACHE_KEY,
      async () => {
        cacheStatus = "MISS";
        return fetchAboutStatsData();
      },
      { expire: STATS_CACHE_TTL }
    );

    return NextResponse.json(stats, {
      status: 200,
      headers: {
        "X-Cache": cacheStatus,
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("Error fetching stats:", sanitizeError(error));
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
