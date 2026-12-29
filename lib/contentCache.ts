import { revalidatePath, revalidateTag } from "next/cache";
import {
  buildCacheKey,
  cacheDelete,
  cacheDeletePattern,
} from "@/lib/cache";
import { ABOUT_STATS_TAG, HOME_ANALYTICS_TAG } from "@/lib/stats";

export const CONTENT_CACHE_KEYS = {
  pdfsBranchSemester: (branch: string, semester: string) =>
    buildCacheKey("pdfs", branch, semester),
  pyqsAll: "pyqs:all",
  syllabusAllPrefix: "syllabus:all",
  searchAll: "search:all",
  searchQueryPrefix: "search:query:",
  statsAbout: "stats:about",
  analyticsStats: "analytics:stats",
} as const;

export async function invalidateSearchCaches(): Promise<void> {
  await Promise.all([
    cacheDelete(CONTENT_CACHE_KEYS.searchAll),
    cacheDeletePattern(`${CONTENT_CACHE_KEYS.searchQueryPrefix}*`),
  ]);
  revalidatePath("/search");
}

export async function invalidateStatsCaches(): Promise<void> {
  await Promise.all([
    cacheDelete(CONTENT_CACHE_KEYS.statsAbout),
    cacheDelete(CONTENT_CACHE_KEYS.analyticsStats),
  ]);
  revalidateTag(ABOUT_STATS_TAG, { expire: 0 });
  revalidateTag(HOME_ANALYTICS_TAG, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/about");
}

async function invalidateDiscoveryCaches(): Promise<void> {
  await Promise.all([invalidateSearchCaches(), invalidateStatsCaches()]);
}

export async function invalidateNotesContent(
  branch: string,
  semester: string
): Promise<void> {
  await cacheDelete(CONTENT_CACHE_KEYS.pdfsBranchSemester(branch, semester));
  await invalidateDiscoveryCaches();
  revalidatePath("/pdfs", "layout");
  revalidatePath("/notes", "layout");
}

export async function invalidatePyqContent(): Promise<void> {
  await Promise.all([
    cacheDelete(CONTENT_CACHE_KEYS.pyqsAll),
    invalidateDiscoveryCaches(),
  ]);
  revalidatePath("/pyqs");
  revalidatePath("/notes", "layout");
}

export async function invalidateSyllabusContent(): Promise<void> {
  await Promise.all([
    cacheDeletePattern(`${CONTENT_CACHE_KEYS.syllabusAllPrefix}*`),
    invalidateDiscoveryCaches(),
  ]);
  revalidatePath("/syllabus");
  revalidatePath("/notes", "layout");
}

export async function invalidateReadmeContent(slug?: string): Promise<void> {
  revalidateTag("readme-content", { expire: 0 });
  await invalidateSearchCaches();
  if (slug) {
    revalidatePath(`/notes/${slug}`);
  } else {
    revalidatePath("/notes", "layout");
  }
}

export async function invalidatePublicLinkReviewCaches(): Promise<void> {
  await Promise.all([
    cacheDelete(CONTENT_CACHE_KEYS.analyticsStats),
    cacheDelete(CONTENT_CACHE_KEYS.statsAbout),
  ]);
  revalidatePath("/admin/public-links");
  revalidatePath("/submissions");
}
