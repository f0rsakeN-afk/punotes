import "server-only";

import { cache } from "react";
import { stackServerApp } from "@/stack/server";
import prisma from "@/lib/prisma";
import {
  buildCacheKey,
  cacheSet,
  getCachedUser,
  invalidateUserCache,
  invalidateUserProfileCache,
  normalizeCachedUser,
  type CachedUser,
} from "@/lib/cache";
import {
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "@/lib/userProfile";
import {
  invalidatePublicContributorContent,
  invalidateUsersDirectoryCache,
} from "@/lib/contentCache";

export type CachedDbUser = CachedUser;

export function isUserBlocked(
  user: Pick<CachedDbUser, "status" | "suspendedUntil">,
  now: Date = new Date()
): boolean {
  if (user.status === "BANNED") return true;
  if (user.status === "SUSPENDED") {
    // A suspension with an elapsed end date is effectively lifted, but the
    // account still needs an explicit admin unsuspend to return to ACTIVE;
    // while SUSPENDED we treat it as blocked only if there is no end or the
    // end is still in the future. Expired suspensions are not blocked.
    if (!user.suspendedUntil) return true;
    const until = new Date(user.suspendedUntil);
    if (Number.isNaN(until.getTime())) return true;
    return until.getTime() > now.getTime();
  }
  return false;
}

/**
 * Request-scoped dedup of Stack Auth verification.
 * Without `cache()`, every `getUser()` in layout + page + API
 * triggers its own network roundtrip to Stack (~200-800ms each).
 * With `cache()`, N calls in one request = 1 verification.
 */
export const getStackUser = cache(async () => {
  try {
    return await stackServerApp.getUser();
  } catch {
    return null;
  }
});

/**
 * Cached DB user lookup (React cache -> Redis 5min -> Postgres).
 * Returns null for signed-out, banned, or actively suspended users.
 */
export const getCurrentUser = cache(async (): Promise<CachedDbUser | null> => {
  const stackUser = await getStackUser();
  if (!stackUser) return null;
  try {
    const user = await getCachedUser(stackUser.id);
    if (!user) return null;
    if (isUserBlocked(user)) return null;
    return user;
  } catch {
    return null;
  }
});

/**
 * Like `getCurrentUser`, but distinguishes "not signed in" from "blocked".
 * Route handlers use this to return 403 for suspended/banned accounts.
 */
export const getActiveUser = cache(async (): Promise<CachedDbUser | null> => {
  const stackUser = await getStackUser();
  if (!stackUser) return null;
  try {
    const user = await getCachedUser(stackUser.id);
    if (!user || isUserBlocked(user)) return null;
    return user;
  } catch {
    return null;
  }
});

/**
 * Resolve the signed-in Stack user and enforce DB status (ban/suspension).
 * `dbUser` may be null for accounts that have never been synced into Postgres,
 * but a blocked DB user always yields `blocked: true`.
 */
export const getSessionIdentity = cache(async () => {
  const stackUser = await getStackUser();
  if (!stackUser) return null;

  try {
    const dbUser = await getCachedUser(stackUser.id);
    if (dbUser && isUserBlocked(dbUser)) {
      return { blocked: true as const, stackUser, dbUser };
    }
    return { blocked: false as const, stackUser, dbUser };
  } catch {
    return null;
  }
});

export const isAdmin = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser();
  return user?.role === "ADMIN";
});

/**
 * Lazily ensure the Stack user exists in Postgres.
 * Safe to call from auth/session paths: it returns the cached row when
 * present and only inserts once for accounts that have never been synced.
 */
export async function ensureUserExists(): Promise<CachedDbUser | null> {
  const stackUser = await getStackUser();
  if (!stackUser?.primaryEmail) return null;

  const safeDisplayName = sanitizeDisplayName(stackUser.displayName);
  const safeProfileImageUrl = sanitizeProfileImageUrl(
    stackUser.profileImageUrl
  );

  const cached = await getCurrentUser().catch(() => null);
  if (cached) {
    // Keep Postgres in sync with Stack Auth in the background. Only writes
    // when something actually changed, then invalidates both the auth and
    // public-profile caches. Fire-and-forget: never await from layouts.
    const updates: {
      email?: string;
      displayName?: string | null;
      profileImageUrl?: string | null;
    } = {};
    if (cached.email !== stackUser.primaryEmail) {
      updates.email = stackUser.primaryEmail;
    }
    if (cached.displayName !== safeDisplayName) {
      updates.displayName = safeDisplayName;
    }
    if (cached.profileImageUrl !== safeProfileImageUrl) {
      updates.profileImageUrl = safeProfileImageUrl;
    }
    if (Object.keys(updates).length > 0) {
      const profileChanged =
        Object.prototype.hasOwnProperty.call(updates, "displayName") ||
        Object.prototype.hasOwnProperty.call(updates, "profileImageUrl");
      prisma.user
        .update({
          where: { stackID: stackUser.id },
          data: updates,
        })
        .then(() =>
          Promise.allSettled([
            invalidateUserCache(stackUser.id),
            invalidateUserProfileCache(stackUser.id),
            ...(profileChanged
              ? [
                  invalidatePublicContributorContent(),
                  invalidateUsersDirectoryCache(),
                ]
              : []),
          ])
        )
        .catch(() => {});
    }
    return cached;
  }

  const existing = await prisma.user.findUnique({
    where: { stackID: stackUser.id },
    select: {
      id: true,
      stackID: true,
      email: true,
      role: true,
      status: true,
      suspendedUntil: true,
      displayName: true,
      profileImageUrl: true,
      preferredBranch: true,
      preferredSemester: true,
    },
  });
  if (existing) {
    const serialized = normalizeCachedUser(existing);
    await cacheSet(buildCacheKey("user", stackUser.id), serialized, {
      expire: 300,
    }).catch(() => {});
    return isUserBlocked(serialized) ? null : serialized;
  }

  const created = await prisma.user
    .create({
      data: {
        stackID: stackUser.id,
        email: stackUser.primaryEmail,
        displayName: safeDisplayName,
        profileImageUrl: safeProfileImageUrl,
        role: "USER",
      },
      select: {
        id: true,
        stackID: true,
        email: true,
        role: true,
        status: true,
        suspendedUntil: true,
        displayName: true,
        profileImageUrl: true,
        preferredBranch: true,
        preferredSemester: true,
      },
    })
    .catch(async (error: unknown) => {
      // Concurrent request created the row (or email is taken); re-read by stackID.
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "P2002"
      ) {
        return prisma.user.findUnique({
          where: { stackID: stackUser.id },
          select: {
            id: true,
            stackID: true,
            email: true,
            role: true,
            status: true,
            suspendedUntil: true,
            displayName: true,
            profileImageUrl: true,
            preferredBranch: true,
            preferredSemester: true,
          },
        });
      }
      throw error;
    });
  if (!created) return null;

  const serialized = normalizeCachedUser(created);
  const safeProfile = {
    displayName: serialized.displayName
      ? sanitizeDisplayName(serialized.displayName)
      : null,
    profileImageUrl: serialized.profileImageUrl
      ? sanitizeProfileImageUrl(serialized.profileImageUrl)
      : null,
  };
  await Promise.allSettled([
    cacheSet(buildCacheKey("user", stackUser.id), serialized, {
      expire: 300,
    }),
    cacheSet(buildCacheKey("profile", stackUser.id), safeProfile, {
      expire: 600,
    }),
    invalidateUsersDirectoryCache(),
    ...(safeProfile.displayName || safeProfile.profileImageUrl
      ? [invalidatePublicContributorContent()]
      : []),
  ]);
  return isUserBlocked(serialized) ? null : serialized;
}
