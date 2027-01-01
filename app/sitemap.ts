import { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";
import {
  semesterSubjectsHref,
  subjectHref,
  type SubjectDirectory,
} from "@/lib/subjects";
import { getSubjectDirectory } from "@/lib/subjectsServer";

const branches = [
  "Computer Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Electronics and Communication",
  "BCA",
  "BIT",
];

const semesters = ["1", "2", "3", "4", "5", "6", "7", "8"];

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  let directory: SubjectDirectory = {
    branches: [],
    totalNotes: 0,
    totalSubjects: 0,
  };
  try {
    directory = await getSubjectDirectory();
  } catch (error) {
    // A sitemap should still serve core routes if the database is briefly
    // unavailable during a rebuild.
    console.error("[Sitemap] Failed to load subject directory:", error);
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${SITE_URL}/pdfs`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/subjects`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/syllabus`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/pyqs`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/share`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const branchRoutes: MetadataRoute.Sitemap = branches.map((branch) => ({
    url: `${SITE_URL}/pdfs/${encodeURIComponent(branch)}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const semesterRoutes: MetadataRoute.Sitemap = branches.flatMap((branch) =>
    semesters.map((sem) => ({
      url: `${SITE_URL}/pdfs/${encodeURIComponent(branch)}/${sem}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }))
  );

  const subjectSemesterRoutes: MetadataRoute.Sitemap =
    directory.branches.flatMap((branch) =>
      branch.semesters.map((semester) => ({
        url: `${SITE_URL}${semesterSubjectsHref(
          branch.branch,
          semester.semester
        )}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }))
    );

  const subjectRoutes: MetadataRoute.Sitemap = directory.branches.flatMap(
    (branch) =>
      branch.semesters.flatMap((semester) =>
        semester.subjects.map((subject) => ({
          url: `${SITE_URL}${subjectHref(
            branch.branch,
            semester.semester,
            subject.slug
          )}`,
          lastModified: now,
          changeFrequency: "weekly" as const,
          priority: 0.8,
        }))
      )
  );

  return [
    ...staticRoutes,
    ...branchRoutes,
    ...semesterRoutes,
    ...subjectSemesterRoutes,
    ...subjectRoutes,
  ];
}
