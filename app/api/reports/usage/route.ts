import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import {
  buildReportBuckets,
  buildUsageCsv,
  DAY_MS,
  MAX_RANGE_DAYS,
  parseUtcDay,
  PG_PERIOD_UNIT,
  toDateKey,
} from "@/lib/reportUtils";
import { z } from "zod";

const querySchema = z.object({
  period: z.enum(["daily", "weekly", "monthly"]).default("daily"),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid startDate")
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid endDate")
    .optional(),
  format: z.enum(["json", "csv"]).default("json"),
});

export async function GET(req: NextRequest) {
  try {
    const rateLimit = await rateLimiters.reports(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.blocked || session.dbUser?.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const parsed = querySchema.safeParse({
      period: searchParams.get("period") ?? undefined,
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
      format: searchParams.get("format") ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const { period, format } = parsed.data;
    const pgPeriodUnit = PG_PERIOD_UNIT[period];

    const todayUtc = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
    const defaultEnd = todayUtc;
    const defaultStart = new Date(defaultEnd.getTime() - 29 * DAY_MS);

    const start = parseUtcDay(parsed.data.startDate, defaultStart);
    const end = parseUtcDay(parsed.data.endDate, defaultEnd);
    if (!start || !end) {
      return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
    }
    if (start.getTime() > end.getTime()) {
      return NextResponse.json(
        { error: "startDate must be on or before endDate" },
        { status: 400 }
      );
    }
    const rangeDays = Math.floor((end.getTime() - start.getTime()) / DAY_MS) + 1;
    if (rangeDays > MAX_RANGE_DAYS) {
      return NextResponse.json(
        { error: `Date range cannot exceed ${MAX_RANGE_DAYS} days` },
        { status: 400 }
      );
    }
    const endExclusive = new Date(end.getTime() + DAY_MS);

    const [visitBucketRows, userBucketRows, summaryRows, newUsers, newSubmissions] =
      await Promise.all([
        prisma.$queryRaw<
          Array<{
            bucket: Date;
            visits: number;
            uniqueVisitors: number;
            activeUsers: number;
          }>
        >`
          SELECT
            DATE_TRUNC(${pgPeriodUnit}, "createdAt") AS bucket,
            COUNT(*)::int AS visits,
            COUNT(DISTINCT "ip")::int AS "uniqueVisitors",
            COUNT(DISTINCT "userId")::int AS "activeUsers"
          FROM "Visit"
          WHERE "createdAt" >= ${start} AND "createdAt" < ${endExclusive}
          GROUP BY 1
          ORDER BY 1 ASC
        `,
        prisma.$queryRaw<Array<{ bucket: Date; newUsers: number }>>`
          SELECT
            DATE_TRUNC(${pgPeriodUnit}, "createdAt") AS bucket,
            COUNT(*)::int AS "newUsers"
          FROM "User"
          WHERE "createdAt" >= ${start} AND "createdAt" < ${endExclusive}
          GROUP BY 1
          ORDER BY 1 ASC
        `,
        prisma.$queryRaw<
          Array<{
            totalVisits: number;
            uniqueVisitors: number;
            activeUsers: number;
          }>
        >`
          SELECT
            COUNT(*)::int AS "totalVisits",
            COUNT(DISTINCT "ip")::int AS "uniqueVisitors",
            COUNT(DISTINCT "userId")::int AS "activeUsers"
          FROM "Visit"
          WHERE "createdAt" >= ${start} AND "createdAt" < ${endExclusive}
        `,
        prisma.user.count({
          where: { createdAt: { gte: start, lt: endExclusive } },
        }),
        prisma.publicLink.count({
          where: { createdAt: { gte: start, lt: endExclusive } },
        }),
      ]);

    const visitMap = new Map(
      visitBucketRows.map((row) => [toDateKey(new Date(row.bucket)), row])
    );
    const userMap = new Map(
      userBucketRows.map((row) => [toDateKey(new Date(row.bucket)), row.newUsers])
    );

    const data = buildReportBuckets(start, endExclusive, period).map((date) => {
      const visitsRow = visitMap.get(date);
      return {
        date,
        visits: visitsRow?.visits ?? 0,
        uniqueVisitors: visitsRow?.uniqueVisitors ?? 0,
        activeUsers: visitsRow?.activeUsers ?? 0,
        newUsers: userMap.get(date) ?? 0,
      };
    });

    const summaryRow = summaryRows[0];
    const report = {
      period,
      dateRange: {
        start: toDateKey(start),
        end: toDateKey(end),
      },
      summary: {
        totalVisits: summaryRow?.totalVisits ?? 0,
        uniqueVisitors: summaryRow?.uniqueVisitors ?? 0,
        activeUsers: summaryRow?.activeUsers ?? 0,
        newUsers,
        newSubmissions,
      },
      data,
    };

    if (format === "csv") {
      const csv = buildUsageCsv(data);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="usage-report-${toDateKey(start)}-to-${toDateKey(end)}.csv"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    return NextResponse.json(report, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Usage report error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 }
    );
  }
}
