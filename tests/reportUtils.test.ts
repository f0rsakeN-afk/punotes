import { describe, expect, test } from "bun:test";

import {
  buildReportBuckets,
  buildUsageCsv,
  DAY_MS,
  escapeCsv,
  MAX_RANGE_DAYS,
  parseUtcDay,
  PG_PERIOD_UNIT,
  toDateKey,
} from "@/lib/reportUtils";

describe("parseUtcDay", () => {
  test("parses valid ISO days and falls back when omitted", () => {
    const fallback = new Date("2026-01-01T00:00:00.000Z");
    expect(parseUtcDay(undefined, fallback)).toBe(fallback);
    expect(parseUtcDay("2024-02-29", fallback)?.toISOString()).toBe(
      "2024-02-29T00:00:00.000Z"
    );
  });

  test("rejects invalid calendar dates and malformed strings", () => {
    const fallback = new Date("2026-01-01T00:00:00.000Z");
    expect(parseUtcDay("2026-02-31", fallback)).toBeNull();
    expect(parseUtcDay("2025-02-29", fallback)).toBeNull();
    expect(parseUtcDay("2026-13-01", fallback)).toBeNull();
    expect(parseUtcDay("2026-1-1", fallback)).toBeNull();
    expect(parseUtcDay("not-a-date", fallback)).toBeNull();
  });
});

describe("buildReportBuckets", () => {
  test("builds inclusive daily buckets to the exclusive end", () => {
    const start = new Date("2026-01-01T00:00:00.000Z");
    const endExclusive = new Date("2026-01-04T00:00:00.000Z");
    expect(buildReportBuckets(start, endExclusive, "daily")).toEqual([
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
    ]);
  });

  test("aligns weekly buckets to Monday", () => {
    const start = new Date("2024-01-03T00:00:00.000Z"); // Wednesday
    const endExclusive = new Date("2024-01-17T00:00:00.000Z");
    expect(buildReportBuckets(start, endExclusive, "weekly")).toEqual([
      "2024-01-01",
      "2024-01-08",
      "2024-01-15",
    ]);
  });

  test("builds monthly buckets from the first of the starting month", () => {
    const start = new Date("2025-11-15T00:00:00.000Z");
    const endExclusive = new Date("2026-02-01T00:00:00.000Z");
    expect(buildReportBuckets(start, endExclusive, "monthly")).toEqual([
      "2025-11-01",
      "2025-12-01",
      "2026-01-01",
    ]);
  });

  test("maps periods to Postgres date_trunc units", () => {
    expect(PG_PERIOD_UNIT).toEqual({
      daily: "day",
      weekly: "week",
      monthly: "month",
    });
    expect(DAY_MS).toBe(86_400_000);
    expect(MAX_RANGE_DAYS).toBe(366);
    expect(toDateKey(new Date("2026-12-29T23:59:59.000Z"))).toBe("2026-12-29");
  });
});

describe("CSV export helpers", () => {
  test("escapes delimiters, quotes, and newlines", () => {
    expect(escapeCsv("plain")).toBe("plain");
    expect(escapeCsv(12)).toBe("12");
    expect(escapeCsv("a,b")).toBe('"a,b"');
    expect(escapeCsv('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsv("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsv("a\r\nb")).toBe('"a\r\nb"');
  });

  test("builds a full usage CSV with header and trailing newline", () => {
    const csv = buildUsageCsv([
      {
        date: "2026-01-01",
        visits: 10,
        uniqueVisitors: 4,
        activeUsers: 2,
        newUsers: 1,
      },
      {
        date: "2026-01-02",
        visits: 0,
        uniqueVisitors: 0,
        activeUsers: 0,
        newUsers: 0,
      },
    ]);
    expect(csv).toBe(
      "Date,Visits,Unique Visitors,Active Users,New Users\n" +
        "2026-01-01,10,4,2,1\n" +
        "2026-01-02,0,0,0,0\n"
    );
  });
});
