export interface PublicUserProfile {
  displayName: string;
  profileImageUrl: string | null;
}

export interface SafeUserSummary {
  displayName: string;
  profileImageUrl: string | null;
}

const MAX_DISPLAY_NAME_LENGTH = 80;
const MAX_PROFILE_IMAGE_URL_LENGTH = 2048;
// Matches a full email or an email embedded in a longer display name, so
// contact details can never leak through an attribution label.
const EMAIL_LIKE_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const IPV4_LITERAL_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;

function isNonPublicHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.+$/, "");
  if (!host) return true;
  // Public hosts must be fully qualified (e.g. example.com), not single-label
  // intranet names such as "printer" or "localhost".
  if (!host.includes(".")) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".localdomain") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa") ||
    host.endsWith(".lan")
  ) {
    return true;
  }
  // Reject IP literals (including bracketed IPv6) so a profile image can never
  // be pointed at loopback, link-local, or private-network hosts.
  if (
    host.startsWith("[") ||
    host.includes(":") ||
    IPV4_LITERAL_PATTERN.test(host)
  ) {
    return true;
  }
  return false;
}

/**
 * Normalize a display name coming from Stack Auth / the database.
 * Returns null when the value is empty, control-heavy, or looks like an email
 * address (display names must never be used to leak contact details).
 */
export function sanitizeDisplayName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;
  if (EMAIL_LIKE_PATTERN.test(cleaned)) return null;
  const trimmed = Array.from(cleaned)
    .slice(0, MAX_DISPLAY_NAME_LENGTH)
    .join("")
    .trim();
  return trimmed || null;
}

/**
 * Only allow safe, public HTTPS image URLs for avatars. Blocks `javascript:`,
 * `data:`, credential-bearing URLs, local/private hosts, and IP literals.
 */
export function sanitizeProfileImageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  // Reject control/format characters before trimming so values containing a
  // trailing newline cannot be silently normalized into a valid URL.
  if (/[\p{Cc}\p{Cf}]/u.test(value)) return null;
  const candidate = value.trim();
  if (
    !candidate ||
    candidate.length > MAX_PROFILE_IMAGE_URL_LENGTH ||
    /\s/.test(candidate)
  ) {
    return null;
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (url.port && url.port !== "443") return null;
    if (isNonPublicHostname(url.hostname)) return null;
    const normalized = url.toString();
    if (normalized.length > MAX_PROFILE_IMAGE_URL_LENGTH) return null;
    return normalized;
  } catch {
    return null;
  }
}

export function getProfileInitials(name: string | null | undefined): string {
  const safeName = sanitizeDisplayName(name);
  if (!safeName) return "?";
  const words = safeName.split(" ").filter(Boolean);
  if (words.length >= 2) {
    return (
      words
        .slice(0, 2)
        .map((word) => Array.from(word)[0] ?? "")
        .join("")
        .toUpperCase() || "?"
    );
  }
  return (
    Array.from(words[0] ?? "")
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

export function toSafeUserSummary(
  user:
    | {
        displayName?: unknown;
        profileImageUrl?: unknown;
      }
    | null
    | undefined,
  fallbackName = "Unknown user"
): SafeUserSummary | null {
  if (!user) return null;
  return {
    displayName: sanitizeDisplayName(user.displayName) ?? fallbackName,
    profileImageUrl: sanitizeProfileImageUrl(user.profileImageUrl),
  };
}
