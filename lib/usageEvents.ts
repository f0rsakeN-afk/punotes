export const CLIENT_USAGE_EVENT_TYPES = [
  "SHARE_CLICK",
  "COPY_LINK",
  "RESOURCE_PREVIEW",
  "OUTBOUND_OPEN",
] as const;

export type ClientUsageEventType = (typeof CLIENT_USAGE_EVENT_TYPES)[number];

export const SERVER_USAGE_EVENT_TYPES = [
  "SEARCH_ZERO_RESULT",
  "RESOURCE_REQUEST",
] as const;

export const USAGE_EVENT_TYPES = [
  ...CLIENT_USAGE_EVENT_TYPES,
  ...SERVER_USAGE_EVENT_TYPES,
] as const;

export type UsageEventType = (typeof USAGE_EVENT_TYPES)[number];

const CLIENT_EVENT_SET = new Set<string>(CLIENT_USAGE_EVENT_TYPES);

export function isClientUsageEventType(
  value: unknown
): value is ClientUsageEventType {
  return typeof value === "string" && CLIENT_EVENT_SET.has(value);
}

const EMAIL_LIKE_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const MAX_SEARCH_QUERY_LENGTH = 80;

/**
 * Normalize a zero-result search for demand analytics.
 * Never persists contact details or control characters; returns null when the
 * query is empty or looks like it contains an email address.
 */
export function normalizeSearchQuery(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/[<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  if (!cleaned) return null;
  if (EMAIL_LIKE_PATTERN.test(cleaned)) return null;
  return Array.from(cleaned).slice(0, MAX_SEARCH_QUERY_LENGTH).join("").trim() || null;
}
