import type { MetadataRoute } from "next";

import {
  ACADEMIC_BRANCHES,
  ACADEMIC_SEMESTERS,
} from "@/lib/academicOptions";
import { SITE_URL } from "@/lib/site";
import {
  semesterSubjectsHref,
  subjectHref,
  type SubjectDirectory,
} from "@/lib/subjects";

export interface SitemapReadme {
  slug: string;
  updatedAt: Date | string;
}

type SitemapEntry = MetadataRoute.Sitemap[number];

const STATIC_ROUTES: Array<{
  path: string;
  changeFrequency: NonNullable<SitemapEntry["changeFrequency"]>;
  priority: number;
}> = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/pdfs", changeFrequency: "weekly", priority: 0.9 },
  { path: "/subjects", changeFrequency: "weekly", priority: 0.9 },
  { path: "/syllabus", changeFrequency: "weekly", priority: 0.9 },
  { path: "/pyqs", changeFrequency: "weekly", priority: 0.9 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/share", changeFrequency: "weekly", priority: 0.6 },
  { path: "/requests", changeFrequency: "weekly", priority: 0.5 },
  { path: "/changelog", changeFrequency: "monthly", priority: 0.4 },
  { path: "/analytics", changeFrequency: "monthly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
];

function siteUrl(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

function validDate(value: Date | string): Date | undefined {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function buildSitemap({
  directory,
  readmes = [],
}: {
  directory?: SubjectDirectory | null;
  readmes?: SitemapReadme[];
}): MetadataRoute.Sitemap {
  const entries = new Map<string, SitemapEntry>();

  const add = (entry: SitemapEntry) => {
    if (!entries.has(entry.url)) entries.set(entry.url, entry);
  };

  for (const route of STATIC_ROUTES) {
    add({
      url: siteUrl(route.path),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    });
  }

  for (const branch of ACADEMIC_BRANCHES) {
    add({
      url: siteUrl(`/pdfs/${encodeURIComponent(branch)}`),
      changeFrequency: "monthly",
      priority: 0.8,
    });

    for (const semester of ACADEMIC_SEMESTERS) {
      add({
        url: siteUrl(
          `/pdfs/${encodeURIComponent(branch)}/${encodeURIComponent(semester)}`
        ),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  for (const branch of directory?.branches ?? []) {
    for (const semester of branch.semesters) {
      add({
        url: siteUrl(
          semesterSubjectsHref(branch.branch, semester.semester)
        ),
        changeFrequency: "weekly",
        priority: 0.7,
      });

      for (const subject of semester.subjects) {
        add({
          url: siteUrl(
            subjectHref(branch.branch, semester.semester, subject.slug)
          ),
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
    }
  }

  for (const readme of readmes) {
    const slug = readme.slug.trim();
    if (!slug) continue;
    const lastModified = validDate(readme.updatedAt);
    add({
      url: siteUrl(`/notes/${encodeURIComponent(slug)}`),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  return Array.from(entries.values());
}
