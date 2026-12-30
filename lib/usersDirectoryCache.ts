import { usersDirectoryCachePattern } from "@/lib/adminUsers";
import { cacheDeletePattern } from "@/lib/cache";

/**
 * Clear every cached directory page (all viewer scopes, queries, and pages).
 * Kept free of Next.js request APIs so scripts and background jobs can reuse
 * the same invalidation path as API routes and server actions.
 */
export async function clearUsersDirectoryCache(): Promise<void> {
  await cacheDeletePattern(usersDirectoryCachePattern());
}
