import "server-only";

import prisma from "@/lib/prisma";
import { buildCacheKey, cacheGetMany, cacheSet } from "@/lib/cache";
import {
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
  type PublicUserProfile,
} from "@/lib/userProfile";

const PROFILE_CACHE_TTL = 600; // 10 minutes

interface CachedProfileRecord {
  displayName: string | null;
  profileImageUrl: string | null;
}

// Sentinel so a missing user/profile is cached briefly instead of hitting
// Postgres on every request.
const MISSING_PROFILE: CachedProfileRecord = {
  displayName: null,
  profileImageUrl: null,
};

export function publicProfileCacheKey(stackID: string): string {
  return buildCacheKey("profile", stackID);
}

function normalizeStoredProfile(record: {
  displayName?: unknown;
  profileImageUrl?: unknown;
}): CachedProfileRecord {
  return {
    displayName: sanitizeDisplayName(record.displayName),
    profileImageUrl: sanitizeProfileImageUrl(record.profileImageUrl),
  };
}

/**
 * Cache entries are runtime JSON, so validate their shape before use. A
 * corrupt or legacy value is treated as a cache miss and refetched safely.
 */
function parseCachedProfileRecord(value: unknown): CachedProfileRecord | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (
    !Object.prototype.hasOwnProperty.call(record, "displayName") ||
    !Object.prototype.hasOwnProperty.call(record, "profileImageUrl")
  ) {
    return null;
  }
  return normalizeStoredProfile(record);
}

/**
 * Batch-resolve Stack IDs to safe public profiles (display name + avatar).
 * Never returns emails, Stack IDs, roles, or status fields. Uses Redis-backed
 * caching and a single Postgres query for cache misses.
 */
export async function getPublicUserProfilesByStackIds(
  stackIds: Array<string | null | undefined>
): Promise<Map<string, PublicUserProfile>> {
  const uniqueIds = Array.from(
    new Set(
      stackIds.filter(
        (id): id is string =>
          typeof id === "string" && id.trim().length > 0 && id.length <= 128
      )
    )
  );
  const result = new Map<string, PublicUserProfile>();
  if (uniqueIds.length === 0) return result;

  const keys = uniqueIds.map(publicProfileCacheKey);
  const cached = await cacheGetMany<unknown>(keys);
  const misses: string[] = [];

  uniqueIds.forEach((id, index) => {
    const profile = parseCachedProfileRecord(cached[index]);
    if (profile) {
      if (profile.displayName || profile.profileImageUrl) {
        result.set(id, {
          displayName: profile.displayName ?? "Anonymous",
          profileImageUrl: profile.profileImageUrl,
        });
      }
    } else {
      misses.push(id);
    }
  });

  if (misses.length === 0) return result;

  const users = await prisma.user.findMany({
    where: { stackID: { in: misses } },
    select: {
      stackID: true,
      displayName: true,
      profileImageUrl: true,
    },
  });
  const byStackId = new Map(users.map((user) => [user.stackID, user]));

  await Promise.all(
    misses.map(async (id) => {
      const user = byStackId.get(id);
      const record = user
        ? normalizeStoredProfile({
            displayName: user.displayName,
            profileImageUrl: user.profileImageUrl,
          })
        : MISSING_PROFILE;

      await cacheSet(publicProfileCacheKey(id), record, {
        expire: PROFILE_CACHE_TTL,
      });

      if (record.displayName || record.profileImageUrl) {
        result.set(id, {
          displayName: record.displayName ?? "Anonymous",
          profileImageUrl: record.profileImageUrl,
        });
      }
    })
  );

  return result;
}

export async function getPublicUserProfile(
  stackID: string | null | undefined
): Promise<PublicUserProfile | null> {
  if (!stackID) return null;
  const profiles = await getPublicUserProfilesByStackIds([stackID]);
  return profiles.get(stackID) ?? null;
}
