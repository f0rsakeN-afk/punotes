import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCachedOrSet } from "@/lib/cache";
import { fetchAboutStatsData } from "@/lib/stats";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { DAY_MS, toDateKey } from "@/lib/reportUtils";

const ANALYTICS_CACHE_KEY = "analytics:stats:v3";
const ANALYTICS_CACHE_TTL = 300; // 5 minutes
const TREND_DAYS = 30;

interface AnalyticsStats {
  overview: {
    totalVisits: number;
    visits7Days: number;
    visits30Days: number;
    uniqueVisitors7Days: number;
    uniqueVisitors30Days: number;
    activeUsers7Days: number;
    activeUsers30Days: number;
    pagesTracked30Days: number;
    avgViewsPerVisitor30Days: number;
    growth7Days: number;
    growth30Days: number;
  };
  topPages: Array<{ path: string; views: number }>;
  dailyVisits: Array<{
    date: string;
    views: number;
    uniqueVisitors: number;
    activeUsers: number;
    newUsers: number;
  }>;
  trafficSources: Array<{ source: string; views: number }>;
  devices: Array<{ device: string; views: number }>;
  content: {
    totalUsers: number;
    anonymousUsers: number | null;
    totalNotes: number;
    totalSyllabus: number;
    totalPYQ: number;
  };
}

function getRequestOrigin(req: Request): string {
  const forwardedHost = req.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host =
    forwardedHost || req.headers.get("host") || new URL(req.url).host;
  const forwardedProto = req.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const isLocal = host.startsWith("localhost") || host.startsWith("127.");
  const proto = forwardedProto || (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}

async function loadAnalyticsStats(origin: string): Promise<AnalyticsStats> {
  const now = new Date();
  // Use UTC day boundaries so the cache, SQL date keys, and charts agree.
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const last7Days = new Date(today.getTime() - 7 * DAY_MS);
  const last30Days = new Date(today.getTime() - 30 * DAY_MS);
  const prev7Days = new Date(last7Days.getTime() - 7 * DAY_MS);
  const prev30Days = new Date(last30Days.getTime() - 30 * DAY_MS);
  const trendStart = new Date(today.getTime() - (TREND_DAYS - 1) * DAY_MS);
  const trendEnd = new Date(today.getTime() + DAY_MS);

  const [
    totalVisits,
    last7DaysVisits,
    last30DaysVisits,
    prev7DaysVisits,
    prev30DaysVisits,
    uniqueVisitors7Days,
    uniqueVisitors30Days,
    activeUsers7Days,
    activeUsers30Days,
    pagesTracked30Days,
    topPages,
    dailyVisitRows,
    dailySignupRows,
    trafficSources,
    devices,
    contentCounts,
  ] = await Promise.all([
    prisma.visit.count(),
    prisma.visit.count({ where: { createdAt: { gte: last7Days } } }),
    prisma.visit.count({ where: { createdAt: { gte: last30Days } } }),
    prisma.visit.count({
      where: { createdAt: { gte: prev7Days, lt: last7Days } },
    }),
    prisma.visit.count({
      where: { createdAt: { gte: prev30Days, lt: last30Days } },
    }),
    (
      prisma.$queryRaw`
        SELECT COUNT(DISTINCT "ip")::int as count
        FROM "Visit"
        WHERE "createdAt" >= ${last7Days}
      ` as Promise<Array<{ count: number }>>
    ).then((res) => res[0]?.count ?? 0),
    (
      prisma.$queryRaw`
        SELECT COUNT(DISTINCT "ip")::int as count
        FROM "Visit"
        WHERE "createdAt" >= ${last30Days}
      ` as Promise<Array<{ count: number }>>
    ).then((res) => res[0]?.count ?? 0),
    (
      prisma.$queryRaw`
        SELECT COUNT(DISTINCT "userId")::int as count
        FROM "Visit"
        WHERE "createdAt" >= ${last7Days} AND "userId" IS NOT NULL
      ` as Promise<Array<{ count: number }>>
    ).then((res) => res[0]?.count ?? 0),
    (
      prisma.$queryRaw`
        SELECT COUNT(DISTINCT "userId")::int as count
        FROM "Visit"
        WHERE "createdAt" >= ${last30Days} AND "userId" IS NOT NULL
      ` as Promise<Array<{ count: number }>>
    ).then((res) => res[0]?.count ?? 0),
    (
      prisma.$queryRaw`
        SELECT COUNT(DISTINCT "path")::int as count
        FROM "Visit"
        WHERE "createdAt" >= ${last30Days}
      ` as Promise<Array<{ count: number }>>
    ).then((res) => res[0]?.count ?? 0),
    prisma.$queryRaw`
      SELECT "path", COUNT(*)::int as views
      FROM "Visit"
      GROUP BY "path"
      ORDER BY views DESC
      LIMIT 10
    ` as Promise<Array<{ path: string; views: number }>>,
    prisma.$queryRaw`
      SELECT
        TO_CHAR(("createdAt" AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD') as date,
        COUNT(*)::int as views,
        COUNT(DISTINCT "ip")::int as "uniqueVisitors",
        COUNT(DISTINCT "userId")::int as "activeUsers"
      FROM "Visit"
      WHERE "createdAt" >= ${trendStart} AND "createdAt" < ${trendEnd}
      GROUP BY 1
      ORDER BY 1 ASC
    ` as Promise<
      Array<{
        date: string;
        views: number;
        uniqueVisitors: number;
        activeUsers: number;
      }>
    >,
    prisma.$queryRaw`
      SELECT
        TO_CHAR(("createdAt" AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD') as date,
        COUNT(*)::int as count
      FROM "User"
      WHERE "createdAt" >= ${trendStart}
        AND "createdAt" < ${trendEnd}
        AND "status" = 'ACTIVE'
      GROUP BY 1
      ORDER BY 1 ASC
    ` as Promise<Array<{ date: string; count: number }>>,
    prisma.$queryRaw`
      SELECT
        CASE
          WHEN "referrer" IS NULL OR "referrer" = '' THEN 'Direct'
          WHEN "referrer" = ${origin} OR "referrer" LIKE ${`${origin}/%`} THEN 'Internal'
          WHEN "referrer" ~* '(google\\.|bing\\.|duckduckgo\\.|search\\.yahoo|yahoo\\.|yandex\\.|ecosia\\.|brave\\.)' THEN 'Search'
          WHEN "referrer" ~* '(x\\.com|twitter\\.com|facebook\\.com|instagram\\.com|linkedin\\.com|reddit\\.com|tiktok\\.com|youtube\\.com|t\\.me|discord\\.)' THEN 'Social'
          ELSE 'Referral'
        END as source,
        COUNT(*)::int as views
      FROM "Visit"
      WHERE "createdAt" >= ${last30Days}
      GROUP BY 1
      ORDER BY views DESC
    ` as Promise<Array<{ source: string; views: number }>>,
    prisma.$queryRaw`
      SELECT
        CASE
          WHEN "userAgent" IS NULL OR "userAgent" = '' OR "userAgent" = 'unknown' THEN 'Other'
          WHEN "userAgent" ~* '(bot|crawler|spider|curl|wget|python|headless)' THEN 'Other'
          WHEN "userAgent" ~* '(ipad|tablet)' THEN 'Tablet'
          WHEN "userAgent" ~* '(mobi|android|iphone|ipod)' THEN 'Mobile'
          ELSE 'Desktop'
        END as device,
        COUNT(*)::int as views
      FROM "Visit"
      WHERE "createdAt" >= ${last30Days}
      GROUP BY 1
      ORDER BY views DESC
    ` as Promise<Array<{ device: string; views: number }>>,
    fetchAboutStatsData(),
  ]);

  const growth7Days =
    prev7DaysVisits > 0
      ? ((last7DaysVisits - prev7DaysVisits) / prev7DaysVisits) * 100
      : 0;
  const growth30Days =
    prev30DaysVisits > 0
      ? ((last30DaysVisits - prev30DaysVisits) / prev30DaysVisits) * 100
      : 0;

  const visitByDate = new Map(dailyVisitRows.map((row) => [row.date, row]));
  const signupsByDate = new Map(
    dailySignupRows.map((row) => [row.date, row.count])
  );
  const dailyVisits = Array.from({ length: TREND_DAYS }, (_, index) => {
    const key = toDateKey(new Date(trendStart.getTime() + index * DAY_MS));
    const visit = visitByDate.get(key);
    return {
      date: key,
      views: visit?.views ?? 0,
      uniqueVisitors: visit?.uniqueVisitors ?? 0,
      activeUsers: visit?.activeUsers ?? 0,
      newUsers: signupsByDate.get(key) ?? 0,
    };
  });

  const avgViewsPerVisitor30Days =
    uniqueVisitors30Days > 0
      ? Math.round((last30DaysVisits / uniqueVisitors30Days) * 10) / 10
      : 0;

  return {
    overview: {
      totalVisits,
      visits7Days: last7DaysVisits,
      visits30Days: last30DaysVisits,
      uniqueVisitors7Days,
      uniqueVisitors30Days,
      activeUsers7Days,
      activeUsers30Days,
      pagesTracked30Days,
      avgViewsPerVisitor30Days,
      growth7Days: Math.round(growth7Days * 10) / 10,
      growth30Days: Math.round(growth30Days * 10) / 10,
    },
    topPages,
    dailyVisits,
    trafficSources,
    devices,
    content: {
      totalUsers: contentCounts.userCount,
      anonymousUsers: contentCounts.anonymousUsers,
      totalNotes: contentCounts.notesCount,
      totalSyllabus: contentCounts.syllabusCount,
      totalPYQ: contentCounts.pyqCount,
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

    const origin = getRequestOrigin(req);
    let cacheStatus = "HIT";
    const stats = await getCachedOrSet(
      ANALYTICS_CACHE_KEY,
      async () => {
        cacheStatus = "MISS";
        return loadAnalyticsStats(origin);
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
