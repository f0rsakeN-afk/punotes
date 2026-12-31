const UTC = "UTC";

const displayDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: UTC,
});

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: UTC,
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: UTC,
});

function toValidDate(value: string | Date | null | undefined): Date | null {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Format a date consistently across server and client (UTC, stable). */
export function formatDisplayDate(
  value: string | Date | null | undefined,
  fallback = ""
): string {
  const date = toValidDate(value);
  return date ? displayDateFormatter.format(date) : fallback;
}

/** Short "Mon d" label for compact metadata and chart ticks. */
export function formatShortDate(
  value: string | Date | null | undefined,
  fallback = ""
): string {
  const date = toValidDate(value);
  return date ? shortDateFormatter.format(date) : fallback;
}

/** Date + 24-hour time in UTC; used by admin log tables. */
export function formatDateTime(
  value: string | Date | null | undefined,
  fallback = ""
): string {
  const date = toValidDate(value);
  return date ? `${dateTimeFormatter.format(date)} UTC` : fallback;
}
