import { revalidatePath, revalidateTag } from "next/cache";
import {
  buildCacheKey,
  cacheDelete,
  cacheDeletePattern,
} from "@/lib/cache";
import { ABOUT_STATS_TAG, HOME_ANALYTICS_TAG } from "@/lib/stats";
import { clearUsersDirectoryCache } from "@/lib/usersDirectoryCache";

export const CONTENT_CACHE_KEYS = {
  pdfsBranchSemester: (branch: string, semester: string) =>
    buildCacheKey("pdfs", branch, semester),
  pyqsAll: "pyqs:all",
  syllabusAllPrefix: "syllabus:all",
  searchAll: "search:all",
  searchQueryPrefix: "search:query:",
  subjectsPrefix: "subjects:",
  statsAbout: "stats:about",
  analyticsStats: "analytics:stats",
  feedbackAll: "feedback:all:v3",
} as const;

type RevalidatePathArgs = Parameters<typeof revalidatePath>;
type RevalidateTagArgs = Parameters<typeof revalidateTag>;

/**
 * Revalidation helpers should never break a write that already succeeded in
 * the database. Log the failure and keep the API response successful.
 */
function safeRevalidatePath(...args: RevalidatePathArgs): void {
  try {
    revalidatePath(...args);
  } catch (error) {
    console.error("[Cache] revalidatePath failed:", args[0], error);
  }
}

function safeRevalidateTag(...args: RevalidateTagArgs): void {
  try {
    revalidateTag(...args);
  } catch (error) {
    console.error("[Cache] revalidateTag failed:", args[0], error);
  }
}

export async function invalidateSearchCaches(): Promise<void> {
  await Promise.allSettled([
    cacheDelete(CONTENT_CACHE_KEYS.searchAll),
    cacheDeletePattern(`${CONTENT_CACHE_KEYS.searchQueryPrefix}*`),
  ]);
  safeRevalidatePath("/search");
}

export async function invalidateStatsCaches(): Promise<void> {
  await Promise.allSettled([
    cacheDelete(CONTENT_CACHE_KEYS.statsAbout),
    cacheDelete(CONTENT_CACHE_KEYS.analyticsStats),
  ]);
  safeRevalidateTag(ABOUT_STATS_TAG, { expire: 0 });
  safeRevalidateTag(HOME_ANALYTICS_TAG, { expire: 0 });
  safeRevalidatePath("/");
  safeRevalidatePath("/about");
}

async function invalidateSubjectCaches(): Promise<void> {
  await cacheDeletePattern(`${CONTENT_CACHE_KEYS.subjectsPrefix}*`);
  safeRevalidatePath("/(main)/subjects", "layout");
}

async function invalidateDiscoveryCaches(): Promise<void> {
  await Promise.allSettled([
    invalidateSearchCaches(),
    invalidateStatsCaches(),
    invalidateSubjectCaches(),
  ]);
}

export async function invalidateNotesContent(
  branch: string,
  semester: string
): Promise<void> {
  await Promise.allSettled([
    cacheDelete(CONTENT_CACHE_KEYS.pdfsBranchSemester(branch, semester)),
    invalidateDiscoveryCaches(),
  ]);
  // With `type: "layout"` Next expects the route file path, including the
  // `(main)` route group. This invalidates every branch/semester page beneath
  // app/(main)/pdfs.
  safeRevalidatePath("/(main)/pdfs", "layout");
}

export async function invalidatePyqContent(): Promise<void> {
  await Promise.allSettled([
    cacheDelete(CONTENT_CACHE_KEYS.pyqsAll),
    invalidateDiscoveryCaches(),
  ]);
  safeRevalidatePath("/pyqs");
}

export async function invalidateSyllabusContent(): Promise<void> {
  await Promise.allSettled([
    cacheDeletePattern(`${CONTENT_CACHE_KEYS.syllabusAllPrefix}*`),
    invalidateDiscoveryCaches(),
  ]);
  safeRevalidatePath("/syllabus");
}

export async function invalidateReadmeContent(slug?: string): Promise<void> {
  safeRevalidateTag("readme-content", { expire: 0 });
  await Promise.allSettled([
    invalidateSearchCaches(),
    invalidateSubjectCaches(),
  ]);
  if (slug) {
    safeRevalidatePath(`/notes/${slug}`);
  } else {
    safeRevalidatePath("/(main)/notes/[slug]", "page");
  }
}

export async function invalidatePublicLinkReviewCaches(): Promise<void> {
  await Promise.allSettled([
    cacheDelete(CONTENT_CACHE_KEYS.analyticsStats),
    cacheDelete(CONTENT_CACHE_KEYS.statsAbout),
  ]);
  safeRevalidatePath("/admin/public-links");
  safeRevalidatePath("/submissions");
}

/**
 * Contributor names/avatars are attached after base Redis cache reads, so
 * profile changes only need ISR/route-cache revalidation for public pages.
 */
export async function invalidatePublicContributorContent(): Promise<void> {
  await Promise.allSettled([cacheDelete(CONTENT_CACHE_KEYS.feedbackAll)]);
  safeRevalidatePath("/syllabus");
  safeRevalidatePath("/pyqs");
  safeRevalidatePath("/(main)/pdfs", "layout");
  // Contributor names/avatars are attached after base subject cache reads;
  // revalidate subject routes so updated public profiles are reflected.
  safeRevalidatePath("/(main)/subjects", "layout");
}

/**
 * The member directory caches every role/query namespace under a shared
 * prefix. Clear all of them whenever profiles, membership, roles, or account
 * status change, then revalidate the page.
 */
export async function invalidateUsersDirectoryCache(): Promise<void> {
  await clearUsersDirectoryCache();
  safeRevalidatePath("/users");
}
