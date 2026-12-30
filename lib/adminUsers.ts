import { z } from "zod";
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

export function parseAdminUsersQuery(searchParams: URLSearchParams) {
  return adminUsersQuerySchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    role: searchParams.get("role") ?? undefined,
    status: searchParams.get("status") ?? undefined,
  });
}
