export type ReportPeriod = "daily" | "weekly" | "monthly";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_RANGE_DAYS = 366;

export const PG_PERIOD_UNIT: Record<ReportPeriod, "day" | "week" | "month"> = {
  daily: "day",
  weekly: "week",
  monthly: "month",
};

/** Parse a YYYY-MM-DD UTC date, rejecting rollover dates like 2026-02-31. */
export function parseUtcDay(
  value: string | undefined,
  fallback: Date
): Date | null {
  if (!value) return fallback;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (parsed.toISOString().slice(0, 10) !== value) return null;
  return parsed;
}

export function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildReportBuckets(
  start: Date,
  endExclusive: Date,
  period: ReportPeriod
): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();

  if (period === "monthly") {
    const cursor = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1)
    );
    while (cursor < endExclusive) {
      const key = toDateKey(cursor);
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(key);
      }
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return keys;
  }

  const stepDays = period === "weekly" ? 7 : 1;
  const cursor = new Date(start);
  // Align weekly buckets to Monday, matching Postgres date_trunc('week').
  if (period === "weekly") {
    const day = cursor.getUTCDay() || 7;
    cursor.setUTCDate(cursor.getUTCDate() - day + 1);
  }
  while (cursor < endExclusive) {
    const key = toDateKey(cursor);
    if (!seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
    cursor.setUTCDate(cursor.getUTCDate() + stepDays);
  }
  return keys;
}

export function escapeCsv(value: string | number): string {
  const raw = String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export interface UsageCsvRow {
  date: string;
  visits: number;
  uniqueVisitors: number;
  activeUsers: number;
  newUsers: number;
}

export function buildUsageCsv(rows: UsageCsvRow[]): string {
  const header = ["Date", "Visits", "Unique Visitors", "Active Users", "New Users"];
  const lines = rows.map((row) =>
    [
      row.date,
      row.visits,
      row.uniqueVisitors,
      row.activeUsers,
      row.newUsers,
    ]
      .map(escapeCsv)
      .join(",")
  );
  return `${header.join(",")}\n${lines.join("\n")}\n`;
}
