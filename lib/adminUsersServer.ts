import "server-only";

import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  ADMIN_USERS_DEFAULT_PAGE_SIZE,
  ADMIN_USERS_MAX_PAGE,
  ADMIN_USERS_MAX_PAGE_SIZE,
  ADMIN_USERS_MAX_SEARCH_LENGTH,
  serializeAdminUsers,
  serializeDirectoryUsers,
  type AdminUserView,
  type AdminUsersQuery,
  type DirectoryUserView,
} from "@/lib/adminUsers";

// Admin listing: only safe fields are ever selected from Postgres. Emails,
// Stack IDs, internal user IDs, home layout data, and moderator IDs are
// deliberately excluded.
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

export interface UsersDirectoryPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UsersDirectoryPage<T extends DirectoryUserView = DirectoryUserView> {
  data: T[];
  pagination: UsersDirectoryPagination;
}

type UsersDirectoryOptions = Partial<AdminUsersQuery> & {
  isAdmin: boolean;
};

export async function getUsersDirectory(
  options: UsersDirectoryOptions & { isAdmin: true }
): Promise<UsersDirectoryPage<AdminUserView>>;
export async function getUsersDirectory(
  options: UsersDirectoryOptions & { isAdmin: false }
): Promise<UsersDirectoryPage<DirectoryUserView>>;
export async function getUsersDirectory(
  options: UsersDirectoryOptions
): Promise<UsersDirectoryPage<DirectoryUserView | AdminUserView>>;
export async function getUsersDirectory({
  isAdmin,
  page = 1,
  limit = ADMIN_USERS_DEFAULT_PAGE_SIZE,
  search = "",
  role,
  status,
}: UsersDirectoryOptions): Promise<
  UsersDirectoryPage<DirectoryUserView | AdminUserView>
> {
  // Keep bounds enforced even if a caller forgets to validate the query.
  const safePage =
    Number.isInteger(page) && page > 0
      ? Math.min(page, ADMIN_USERS_MAX_PAGE)
      : 1;
  const safeLimit =
    Number.isInteger(limit) && limit > 0
      ? Math.min(limit, ADMIN_USERS_MAX_PAGE_SIZE)
      : ADMIN_USERS_DEFAULT_PAGE_SIZE;
  const safeSearch =
    typeof search === "string"
      ? search
          .replace(/[\p{Cc}\p{Cf}]/gu, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, ADMIN_USERS_MAX_SEARCH_LENGTH)
      : "";

  const where: Prisma.UserWhereInput = {};
  if (safeSearch) {
    // Search by display name only — never email, Stack ID, or internal ID.
    where.displayName = { contains: safeSearch, mode: "insensitive" };
  }
  if (isAdmin) {
    if (role === "USER" || role === "ADMIN") where.role = role;
    if (status === "ACTIVE" || status === "SUSPENDED" || status === "BANNED") {
      where.status = status;
    }
  }

  const skip = (safePage - 1) * safeLimit;
  const [rows, total] = await Promise.all([
    isAdmin
      ? prisma.user.findMany({
          where,
          // Internal id is used only as a deterministic tiebreaker and is
          // never returned to the client.
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip,
          take: safeLimit,
          select: ADMIN_USER_SELECT,
        })
      : prisma.user.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip,
          take: safeLimit,
          select: DIRECTORY_USER_SELECT,
        }),
    prisma.user.count({ where }),
  ]);

  const data = isAdmin
    ? serializeAdminUsers(rows)
    : serializeDirectoryUsers(rows);

  return {
    data,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  } as UsersDirectoryPage<DirectoryUserView | AdminUserView>;
}
