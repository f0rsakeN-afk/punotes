import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";

export interface AboutStatsData {
  userCount: number;
  notesCount: number;
  syllabusCount: number;
  pyqCount: number;
}

export interface HomeAnalyticsData {
  overview: {
    totalVisits: number;
    visits7Days: number;
    uniqueVisitors7Days: number;
  };
  content: {
    totalUsers: number;
  };
}

export const ABOUT_STATS_TAG = "about-stats";
export const HOME_ANALYTICS_TAG = "home-analytics";

const ABOUT_STATS_TTL = 3600; // 1 hour
const HOME_ANALYTICS_TTL = 300; // 5 minutes

const getCachedAboutStats = unstable_cache(
  async (): Promise<AboutStatsData> => {
    const [userCount, notesCount, syllabusCount, pyqCount] = await Promise.all([
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.notes.count(),
      prisma.syllabus.count(),
      prisma.pYQ.count(),
    ]);

    return { userCount, notesCount, syllabusCount, pyqCount };
  },
  ["about-stats"],
  {
    revalidate: ABOUT_STATS_TTL,
    tags: [ABOUT_STATS_TAG],
  }
);

const getCachedHomeAnalytics = unstable_cache(
  async (): Promise<HomeAnalyticsData> => {
    const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [totalVisits, visits7Days, uniqueRows, totalUsers] = await Promise.all([
      prisma.visit.count(),
      prisma.visit.count({ where: { createdAt: { gte: last7Days } } }),
      prisma.$queryRaw`
        SELECT COUNT(DISTINCT ip)::int as count FROM "Visit" WHERE "createdAt" >= ${last7Days}
      ` as Promise<Array<{ count: number }>>,
      prisma.user.count({ where: { status: "ACTIVE" } }),
    ]);

    return {
      overview: {
        totalVisits,
        visits7Days,
        uniqueVisitors7Days: uniqueRows[0]?.count ?? 0,
      },
      content: { totalUsers },
    };
  },
  ["home-analytics"],
  {
    revalidate: HOME_ANALYTICS_TTL,
    tags: [HOME_ANALYTICS_TAG],
  }
);

/**
 * Server-side stats used by the prerendered/ISR Home and About pages.
 * Cached with Next's data cache (`unstable_cache`) instead of Redis so page
 * rendering cannot hang on a misconfigured Redis client. Failures are caught
 * outside the cache scope so they are never cached and pages render fallbacks.
 */
export async function getAboutStats(): Promise<AboutStatsData | null> {
  try {
    return await getCachedAboutStats();
  } catch (error) {
    console.error("Error loading about stats:", error);
    return null;
  }
}

/**
 * Minimal analytics slice rendered on Home. Uses the same 5 minute cadence as
 * `/api/analytics/stats`.
 */
export async function getHomeAnalytics(): Promise<HomeAnalyticsData | null> {
  try {
    return await getCachedHomeAnalytics();
  } catch (error) {
    console.error("Error loading home analytics:", error);
    return null;
  }
}
