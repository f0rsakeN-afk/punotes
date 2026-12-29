import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCachedOrSet } from "@/lib/cache";
import { fetchAboutStatsData } from "@/lib/stats";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { startOfDay, subDays, format } from "date-fns";

const ANALYTICS_CACHE_KEY = "analytics:stats";
const ANALYTICS_CACHE_TTL = 300; // 5 minutes

interface AnalyticsStats {
  overview: {
    totalVisits: number;
    visits7Days: number;
    visits30Days: number;
    uniqueVisitors7Days: number;
    uniqueVisitors30Days: number;
    growth7Days: number;
    growth30Days: number;
  };
  topPages: Array<{ path: string; views: number }>;
  dailyVisits: Array<{ date: string; views: number }>;
  content: {
    totalUsers: number;
    anonymousUsers: number | null;
    totalNotes: number;
    totalSyllabus: number;
    totalPYQ: number;
    pendingSubmissions: number;
  };
}

async function loadAnalyticsStats(): Promise<AnalyticsStats> {
  const today = startOfDay(new Date());
  const last7Days = subDays(today, 7);
  const last30Days = subDays(today, 30);
  const prev7Days = subDays(last7Days, 7);
  const prev30Days = subDays(last30Days, 30);

  const [
    totalVisits,
    last7DaysVisits,
    last30DaysVisits,
    prev7DaysVisits,
    prev30DaysVisits,
    uniqueVisitors7Days,
    uniqueVisitors30Days,
    topPages,
    dailyVisits,
    contentCounts,
    pendingLinks,
  ] = await Promise.all([
    prisma.visit.count(),
    prisma.visit.count({ where: { createdAt: { gte: last7Days } } }),
    prisma.visit.count({ where: { createdAt: { gte: last30Days } } }),
    prisma.visit.count({ where: { createdAt: { gte: prev7Days, lt: last7Days } } }),
    prisma.visit.count({ where: { createdAt: { gte: prev30Days, lt: last30Days } } }),
    (prisma.$queryRaw`SELECT COUNT(DISTINCT ip)::int as count FROM "Visit" WHERE "createdAt" >= ${last7Days}` as Promise<Array<{ count: number }>>).then((res) => res[0]?.count ?? 0),
    (prisma.$queryRaw`SELECT COUNT(DISTINCT ip)::int as count FROM "Visit" WHERE "createdAt" >= ${last30Days}` as Promise<Array<{ count: number }>>).then((res) => res[0]?.count ?? 0),
    prisma.$queryRaw`
      SELECT path, COUNT(*)::int as views
      FROM "Visit"
      GROUP BY path
      ORDER BY views DESC
      LIMIT 10
    ` as Promise<Array<{ path: string; views: number }>>,
    prisma.$queryRaw`
      SELECT DATE("createdAt") as date, COUNT(*)::int as count
      FROM "Visit"
      WHERE "createdAt" >= ${subDays(today, 14)}
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `,
    fetchAboutStatsData(),
    prisma.publicLink.count({ where: { status: "PENDING" } }),
  ]);

  const growth7Days =
    prev7DaysVisits > 0
      ? ((last7DaysVisits - prev7DaysVisits) / prev7DaysVisits) * 100
      : 0;
  const growth30Days =
    prev30DaysVisits > 0
      ? ((last30DaysVisits - prev30DaysVisits) / prev30DaysVisits) * 100
      : 0;

  return {
    overview: {
      totalVisits,
      visits7Days: last7DaysVisits,
      visits30Days: last30DaysVisits,
      uniqueVisitors7Days,
      uniqueVisitors30Days,
      growth7Days: Math.round(growth7Days * 10) / 10,
      growth30Days: Math.round(growth30Days * 10) / 10,
    },
    topPages,
    dailyVisits: (dailyVisits as Array<{ date: Date; count: number }>).map((d) => ({
      date: format(new Date(d.date), "MMM dd"),
      views: d.count,
    })),
    content: {
      totalUsers: contentCounts.userCount,
      anonymousUsers: contentCounts.anonymousUsers,
      totalNotes: contentCounts.notesCount,
      totalSyllabus: contentCounts.syllabusCount,
      totalPYQ: contentCounts.pyqCount,
      pendingSubmissions: pendingLinks,
    },
  };
}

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
      ANALYTICS_CACHE_KEY,
      async () => {
        cacheStatus = "MISS";
        return loadAnalyticsStats();
      },
      { expire: ANALYTICS_CACHE_TTL }
    );

    return NextResponse.json(stats, {
      status: 200,
      headers: {
        "X-Cache": cacheStatus,
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("Analytics stats error:", sanitizeError(error));
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
