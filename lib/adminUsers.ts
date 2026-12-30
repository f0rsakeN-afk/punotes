import { z } from "zod";
import type { Prisma } from "@/app/generated/prisma/client";
import { buildCacheKey } from "@/lib/cacheKey";
import {
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "@/lib/userProfile";

export const ADMIN_USER_ROLES = ["USER", "ADMIN"] as const;
export type AdminUserRole = (typeof ADMIN_USER_ROLES)[number];

export const ADMIN_USER_STATUSES = ["ACTIVE", "SUSPENDED", "BANNED"] as const;
export type AdminUserStatus = (typeof ADMIN_USER_STATUSES)[number];

export const ADMIN_USERS_DEFAULT_PAGE_SIZE = 20;
export const ADMIN_USERS_MAX_PAGE_SIZE = 100;
export const ADMIN_USERS_MAX_PAGE = 1000;
export const ADMIN_USERS_MAX_SEARCH_LENGTH = 80;
export const ADMIN_USERS_UNNAMED = "Unnamed user";
export const USERS_DIRECTORY_CACHE_PREFIX = "users:directory:v1";
export const USERS_DIRECTORY_CACHE_TTL = 60; // seconds

export function usersDirectoryCachePattern(): string {
  return `${USERS_DIRECTORY_CACHE_PREFIX}:*`;
}

// Only safe fields are ever selected from Postgres. Emails, Stack IDs, internal
// user IDs, home layout data, and moderator IDs are deliberately excluded.
// Keep these as explicit allow-lists and cover them in tests so a future edit
// cannot silently leak a column into an API/RSC payload.
export const ADMIN_USER_SELECT = {
  displayName: true,
  profileImageUrl: true,
  role: true,
  status: true,
  createdAt: true,
  lastSeenAt: true,
  suspendedAt: true,
  suspendedUntil: true,
} as const satisfies Prisma.UserSelect;

// Non-admin listing: even narrower select — moderation fields never leave DB.
export const DIRECTORY_USER_SELECT = {
  displayName: true,
  profileImageUrl: true,
} as const satisfies Prisma.UserSelect;

const adminUsersQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(ADMIN_USERS_MAX_PAGE)
    .default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(ADMIN_USERS_MAX_PAGE_SIZE)
    .default(ADMIN_USERS_DEFAULT_PAGE_SIZE),
  search: z
    .string()
    .max(ADMIN_USERS_MAX_SEARCH_LENGTH)
    .transform((value) =>
      value.replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim()
    )
    .optional()
    .default(""),
  role: z.enum(ADMIN_USER_ROLES).optional(),
  status: z.enum(ADMIN_USER_STATUSES).optional(),
});

export type AdminUsersQuery = z.output<typeof adminUsersQuerySchema>;

export interface AdminUserSource {
  displayName?: unknown;
  profileImageUrl?: unknown;
  role?: unknown;
  status?: unknown;
  createdAt?: unknown;
  lastSeenAt?: unknown;
  suspendedAt?: unknown;
  suspendedUntil?: unknown;
}

/**
 * Safe public member summary shown to any signed-in user.
 * Never add email, stackID, Prisma id, role, status, or moderation fields.
 */
export interface DirectoryUserView {
  displayName: string;
  profileImageUrl: string | null;
}

/**
 * Explicit allow-list of safe admin-facing user fields.
 * Never add email, stackID, Prisma id, homeLayout, suspendedBy, or free-form
 * moderation notes here: this object is serialized into RSC/API payloads.
 */
export interface AdminUserView extends DirectoryUserView {
  role: AdminUserRole;
  status: AdminUserStatus;
  createdAt: string | null;
  lastSeenAt: string | null;
  suspendedAt: string | null;
  suspendedUntil: string | null;
}

export interface UsersDirectoryPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UsersDirectoryPage<
  T extends DirectoryUserView = DirectoryUserView,
> {
  data: T[];
  pagination: UsersDirectoryPagination;
}

export interface UsersDirectoryCacheKeyInput {
  isAdmin: boolean;
  page: number;
  limit: number;
  search?: string;
  role?: AdminUserRole;
  status?: AdminUserStatus;
}

/**
 * Namespaced cache key. Admin and non-admin entries live in separate scopes
 * so a cached moderation payload can never be served to a normal user (and
 * vice versa). Search is URI-encoded so separators cannot collide with fields.
 */
export function usersDirectoryCacheKey({
  isAdmin,
  page,
  limit,
  search = "",
  role,
  status,
}: UsersDirectoryCacheKeyInput): string {
  return buildCacheKey(
    USERS_DIRECTORY_CACHE_PREFIX,
    isAdmin ? "admin" : "directory",
    String(page),
    String(limit),
    encodeURIComponent(search.trim().toLowerCase()),
    isAdmin ? (role ?? "all") : "default",
    isAdmin ? (status ?? "all") : "default"
  );
}

function toIsoDate(value: unknown): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const date = new Date(trimmed);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

/**
 * Convert a raw user row into the minimal directory DTO (two fields only).
 * Display names that look like contact details and unsafe avatar URLs are
 * dropped; unknown/extra columns are ignored.
 */
export function serializeDirectoryUser(user: AdminUserSource): DirectoryUserView {
  return {
    displayName: sanitizeDisplayName(user.displayName) ?? ADMIN_USERS_UNNAMED,
    profileImageUrl: sanitizeProfileImageUrl(user.profileImageUrl),
  };
}

export function serializeDirectoryUsers(
  users: readonly AdminUserSource[]
): DirectoryUserView[] {
  return users.map(serializeDirectoryUser);
}

/**
 * Convert a raw user row into the admin-only view DTO. Only allow-listed
 * fields are copied; unknown/extra columns are ignored.
 */
export function serializeAdminUser(user: AdminUserSource): AdminUserView {
  return {
    ...serializeDirectoryUser(user),
    role: user.role === "ADMIN" ? "ADMIN" : "USER",
    status:
      user.status === "SUSPENDED" || user.status === "BANNED"
        ? user.status
        : "ACTIVE",
    createdAt: toIsoDate(user.createdAt),
    lastSeenAt: toIsoDate(user.lastSeenAt),
    suspendedAt: toIsoDate(user.suspendedAt),
    suspendedUntil: toIsoDate(user.suspendedUntil),
  };
}

export function serializeAdminUsers(
  users: readonly AdminUserSource[]
): AdminUserView[] {
  return users.map(serializeAdminUser);
}

function parseCachedPagination(
  value: unknown
): UsersDirectoryPagination | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const { page, limit, total } = record;
  if (
    typeof page !== "number" ||
    !Number.isInteger(page) ||
    page < 1 ||
    typeof limit !== "number" ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > ADMIN_USERS_MAX_PAGE_SIZE ||
    typeof total !== "number" ||
    !Number.isInteger(total) ||
    total < 0
  ) {
    return null;
  }
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Validate and re-sanitize a Redis-cached directory response. Cached values
 * are runtime JSON, so they may be corrupt or from an older payload shape.
 * Serializers drop any extra fields, including admin-only fields if a cached
 * admin payload were ever read through the non-admin parser.
 */
export function parseCachedUsersDirectoryPage(
  value: unknown,
  isAdmin: boolean
): UsersDirectoryPage<DirectoryUserView | AdminUserView> | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (
    !Array.isArray(record.data) ||
    record.data.length > ADMIN_USERS_MAX_PAGE_SIZE
  ) {
    return null;
  }
  const pagination = parseCachedPagination(record.pagination);
  if (!pagination) return null;

  const data: Array<DirectoryUserView | AdminUserView> = [];
  for (const item of record.data) {
    if (!item || typeof item !== "object") return null;
    const user = item as AdminUserSource;
    data.push(
      isAdmin ? serializeAdminUser(user) : serializeDirectoryUser(user)
    );
  }
  return { data, pagination };
}

export function parseAdminUsersQuery(searchParams: URLSearchParams) {
  return adminUsersQuerySchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    role: searchParams.get("role") ?? undefined,
    status: searchParams.get("status") ?? undefined,
  });
}
