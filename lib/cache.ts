import { getRedis } from './redis';
import prisma from '@/lib/prisma';
import { buildCacheKey } from './cacheKey';
import {
  normalizeAcademicBranch,
  normalizeAcademicSemester,
} from '@/lib/academicOptions';

export { buildCacheKey };

interface CacheOptions {
  expire?: number; // TTL in seconds, default 1 hour
  keyPrefix?: string;
}

const DEFAULT_TTL = 3600; // 1 hour
const USER_CACHE_TTL = 300; // 5 minutes

export type CachedUserStatus = "ACTIVE" | "SUSPENDED" | "BANNED";

export interface CachedUser {
  id: string;
  stackID: string;
  email: string;
  role: string;
  status: CachedUserStatus;
  suspendedUntil: string | null;
  displayName: string | null;
  profileImageUrl: string | null;
  preferredBranch: string | null;
  preferredSemester: string | null;
}

const userSelect = {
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
} as const;

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const redis = await getRedis();
    const data = await redis.get(key);
    if (!data) return null;
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Redis HIT] ${key}`);
    }
    return JSON.parse(data) as T;
  } catch (error) {
    console.error('[Redis Error] get:', error);
    return null; // Fallback to DB on Redis failure
  }
}

/**
 * Batch cache read. Returns one entry per key (null for misses) and degrades
 * gracefully to all misses when Redis is unavailable.
 */
export async function cacheGetMany<T>(keys: string[]): Promise<Array<T | null>> {
  if (keys.length === 0) return [];
  try {
    const redis = await getRedis();
    const values = await redis.mGet(keys);
    return values.map((data) => {
      if (!data) return null;
      try {
        return JSON.parse(data) as T;
      } catch {
        return null;
      }
    });
  } catch (error) {
    console.error('[Redis Error] mget:', error);
    return keys.map(() => null);
  }
}

export async function cacheSet<T>(
  key: string,
  value: T,
  options: CacheOptions = {}
): Promise<void> {
  try {
    const redis = await getRedis();
    const ttl = options.expire ?? DEFAULT_TTL;
    await redis.setEx(key, ttl, JSON.stringify(value));
  } catch (error) {
    console.error('[Redis Error] set:', error);
    // Silently fail - app continues without caching
  }
}

// Deduplicate concurrent cache misses inside a single process so a burst of
// identical requests runs the loader once instead of stampeding the DB.
type InflightEntry = { promise: Promise<unknown>; expiresAt: number };
const globalForCache = global as unknown as {
  cacheInflight?: Map<string, InflightEntry>;
  cacheEpoch?: { value: number };
};
const inflight: Map<string, InflightEntry> =
  globalForCache.cacheInflight ?? new Map();
globalForCache.cacheInflight = inflight;

// Bumped on every invalidation. A loader that started before an invalidation
// must not repopulate Redis with the stale value it fetched from the DB.
const epoch = globalForCache.cacheEpoch ?? { value: 0 };
globalForCache.cacheEpoch = epoch;

const INFLIGHT_TTL_MS = 30_000;

function patternMatches(pattern: string, key: string): boolean {
  if (!pattern.includes("*")) return pattern === key;
  const escaped = pattern
    .split("*")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${escaped}$`).test(key);
}

function clearInflight(pattern: string): void {
  for (const key of inflight.keys()) {
    if (patternMatches(pattern, key)) inflight.delete(key);
  }
}

export async function cacheDelete(key: string): Promise<void> {
  epoch.value += 1;
  clearInflight(key);
  try {
    const redis = await getRedis();
    await redis.del(key);
  } catch (error) {
    console.error('[Redis Error] delete:', error);
  }
}

export async function cacheDeletePattern(pattern: string): Promise<void> {
  epoch.value += 1;
  clearInflight(pattern);
  try {
    const redis = await getRedis();
    let cursor: string = "0";
    do {
      const result = await redis.scan(cursor, { MATCH: pattern, COUNT: 100 });
      cursor = result.cursor;
      if (result.keys.length > 0) {
        await redis.unlink(result.keys);
      }
    } while (cursor !== "0");
  } catch (error) {
    console.error('Cache delete pattern error:', error);
  }
}

export async function getCachedOrSet<T>(
  key: string,
  loader: () => Promise<T>,
  options: CacheOptions = {}
): Promise<T> {
  const startEpoch = epoch.value;
  const cached = await cacheGet<T>(key);
  if (cached !== null && cached !== undefined) return cached;

  const existing = inflight.get(key);
  if (existing && existing.expiresAt > Date.now()) {
    return existing.promise as Promise<T>;
  }

  const entry: { promise: Promise<T> } = {
    promise: Promise.resolve(undefined as T),
  };
  entry.promise = (async () => {
    try {
      const value = await loader();
      if (
        value !== null &&
        value !== undefined &&
        epoch.value === startEpoch
      ) {
        await cacheSet(key, value, options);
      }
      return value;
    } finally {
      const current = inflight.get(key);
      if (current?.promise === entry.promise) inflight.delete(key);
    }
  })();

  inflight.set(key, {
    promise: entry.promise,
    expiresAt: Date.now() + INFLIGHT_TTL_MS,
  });
  return entry.promise;
}

export async function getCachedUser(stackID: string): Promise<CachedUser | null> {
  const cacheKey = buildCacheKey("user", stackID);

  const cached = await cacheGet<CachedUser>(cacheKey);
  if (cached) {
    return {
      ...cached,
      displayName: cached.displayName ?? null,
      profileImageUrl: cached.profileImageUrl ?? null,
      // Older cached rows predate study preferences. Normalize on read so a
      // stale cache entry can never inject unknown values into the UI.
      preferredBranch: normalizeAcademicBranch(cached.preferredBranch),
      preferredSemester: normalizeAcademicSemester(cached.preferredSemester),
    };
  }

  const user = await prisma.user.findUnique({
    where: { stackID },
    select: userSelect,
  });
  if (!user) return null;

  const serialized: CachedUser = {
    id: user.id,
    stackID: user.stackID,
    email: user.email,
    role: user.role,
    status: user.status as CachedUserStatus,
    suspendedUntil: user.suspendedUntil ? user.suspendedUntil.toISOString() : null,
    displayName: user.displayName,
    profileImageUrl: user.profileImageUrl,
    preferredBranch: normalizeAcademicBranch(user.preferredBranch),
    preferredSemester: normalizeAcademicSemester(user.preferredSemester),
  };

  await cacheSet(cacheKey, serialized, { expire: USER_CACHE_TTL });
  return serialized;
}

export function normalizeCachedUser(user: {
  id: string;
  stackID: string;
  email: string;
  role: string;
  status: CachedUserStatus;
  suspendedUntil: Date | string | null;
  displayName: string | null;
  profileImageUrl: string | null;
  preferredBranch?: string | null;
  preferredSemester?: string | null;
}): CachedUser {
  return {
    id: user.id,
    stackID: user.stackID,
    email: user.email,
    role: user.role,
    status: user.status,
    suspendedUntil:
      user.suspendedUntil instanceof Date
        ? user.suspendedUntil.toISOString()
        : user.suspendedUntil,
    displayName: user.displayName ?? null,
    profileImageUrl: user.profileImageUrl ?? null,
    preferredBranch: normalizeAcademicBranch(user.preferredBranch),
    preferredSemester: normalizeAcademicSemester(user.preferredSemester),
  };
}

export async function invalidateUserProfileCache(stackID: string): Promise<void> {
  await cacheDelete(buildCacheKey("profile", stackID));
}

export async function invalidateUserCache(stackID: string): Promise<void> {
  await cacheDelete(buildCacheKey("user", stackID));
}
