import "server-only";

import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { cacheGet, cacheSet } from "@/lib/cache";
import {
  ADMIN_USER_SELECT,
  ADMIN_USERS_DEFAULT_PAGE_SIZE,
  ADMIN_USERS_MAX_PAGE,
  ADMIN_USERS_MAX_PAGE_SIZE,
  ADMIN_USERS_MAX_SEARCH_LENGTH,
  DIRECTORY_USER_SELECT,
  USERS_DIRECTORY_CACHE_TTL,
  parseCachedUsersDirectoryPage,
  serializeAdminUsers,
  serializeDirectoryUsers,
  usersDirectoryCacheKey,
  type AdminUserView,
  type AdminUsersQuery,
  type DirectoryUserView,
  type UsersDirectoryPage,
} from "@/lib/adminUsers";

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

  const cacheKey = usersDirectoryCacheKey({
    isAdmin,
    page: safePage,
    limit: safeLimit,
    search: safeSearch,
    role: isAdmin ? role : undefined,
    status: isAdmin ? status : undefined,
  });

  // Redis cache is namespaced by viewer scope (admin vs directory) and query.
  // Cached payloads are validated/re-sanitized before use.
  const cached = parseCachedUsersDirectoryPage(
    await cacheGet<unknown>(cacheKey),
    isAdmin
  );
  if (
    cached &&
    cached.pagination.page === safePage &&
    cached.pagination.limit === safeLimit &&
    cached.data.length <= safeLimit
  ) {
    return cached as UsersDirectoryPage<DirectoryUserView | AdminUserView>;
  }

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

  const response = {
    data,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  } as UsersDirectoryPage<DirectoryUserView | AdminUserView>;

  await cacheSet(cacheKey, response, { expire: USERS_DIRECTORY_CACHE_TTL });
  return response;
}
