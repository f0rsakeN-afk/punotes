import {
  RESOURCE_TYPE_LABEL,
  type ResourceType,
} from "@/lib/resourceMeta";

export type FavoriteType = ResourceType;

export interface FavoriteMeta {
  title: string;
  subtitle: string;
  branch: string;
  semester: string;
  fileSize: string | null;
  year: string | null;
  subject: string | null;
  href: string;
}

export interface Favorite {
  id: string;
  type: FavoriteType;
  itemId: string;
  createdAt: string;
  meta: FavoriteMeta;
}

export function favoriteDeepLink(
  type: FavoriteType,
  itemId: string,
  branch: string,
  semester: string
): string {
  const focus = `focus=${encodeURIComponent(itemId)}`;
  if (type === "NOTES") {
    return `/pdfs/${encodeURIComponent(branch)}/${encodeURIComponent(semester)}?${focus}`;
  }
  if (type === "SYLLABUS") return `/syllabus?${focus}`;
  return `/pyqs?${focus}`;
}

function optionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 500 ? trimmed : null;
}

function normalizeMeta(value: unknown): FavoriteMeta | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const title = optionalString(record.title);
  const branch = optionalString(record.branch);
  const semester = optionalString(record.semester);
  const href = optionalString(record.href);
  if (!title || !branch || !semester || !href) return null;
  if (!href.startsWith("/")) return null;
  return {
    title,
    subtitle: optionalString(record.subtitle) ?? "",
    branch,
    semester,
    fileSize: optionalString(record.fileSize),
    year: optionalString(record.year),
    subject: optionalString(record.subject),
    href,
  };
}

/**
 * Explicit public allow-list for favorite records. Metadata is required: a
 * legacy cache entry without it is treated as a miss so the route refetches
 * and enriches the item instead of rendering a dead "Notes" card.
 */
export function normalizeFavorite(value: unknown): Favorite | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.itemId !== "string" ||
    (record.type !== "NOTES" &&
      record.type !== "SYLLABUS" &&
      record.type !== "PYQ")
  ) {
    return null;
  }
  const createdAt =
    record.createdAt instanceof Date
      ? record.createdAt.toISOString()
      : typeof record.createdAt === "string"
        ? record.createdAt
        : null;
  if (!createdAt) return null;
  const meta = normalizeMeta(record.meta);
  if (!meta) return null;
  return {
    id: record.id,
    type: record.type,
    itemId: record.itemId,
    createdAt,
    meta,
  };
}

export function normalizeFavorites(value: unknown): Favorite[] | null {
  if (!Array.isArray(value)) return null;
  const normalized: Favorite[] = [];
  for (const item of value) {
    const favorite = normalizeFavorite(item);
    if (!favorite) return null;
    normalized.push(favorite);
  }
  return normalized;
}

export function favoriteFallbackMeta(
  type: FavoriteType,
  _itemId: string
): FavoriteMeta {
  return {
    title: `${RESOURCE_TYPE_LABEL[type]} resource`,
    subtitle: "This resource is no longer available in the library.",
    branch: "",
    semester: "",
    fileSize: null,
    year: null,
    subject: null,
    href: "/pdfs",
  };
}
