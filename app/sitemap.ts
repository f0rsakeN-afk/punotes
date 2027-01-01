import type { MetadataRoute } from "next";

import prisma from "@/lib/prisma";
import { buildSitemap, type SitemapReadme } from "@/lib/sitemap";
import type { SubjectDirectory } from "@/lib/subjects";
import { getSubjectDirectory } from "@/lib/subjectsServer";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [directoryResult, readmesResult] = await Promise.allSettled([
    getSubjectDirectory(),
    prisma.readme.findMany({
      select: { slug: true, updatedAt: true },
    }),
  ]);

  let directory: SubjectDirectory | null = null;
  if (directoryResult.status === "fulfilled") {
    directory = directoryResult.value;
  } else {
    // A sitemap should still serve core routes if the database is briefly
    // unavailable during a rebuild.
    console.error(
      "[Sitemap] Failed to load subject directory:",
      directoryResult.reason
    );
  }

  let readmes: SitemapReadme[] = [];
  if (readmesResult.status === "fulfilled") {
    readmes = readmesResult.value;
  } else {
    console.error(
      "[Sitemap] Failed to load notes:",
      readmesResult.reason
    );
  }

  return buildSitemap({ directory, readmes });
}
