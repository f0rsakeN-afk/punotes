import { Suspense } from "react";
import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getCachedOrSet } from "@/lib/cache";
import { attachPublicContributors } from "@/lib/publicLinks";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { FavoritesProvider } from "@/hooks/useFavorites";
import { SearchSyllabusClient as SyllabusClient } from "./syllabus-client";

export const metadata: Metadata = {
  title: "Syllabus – Purbanchal University Complete Syllabus",
  description:
    "Browse and download the official Purbanchal University syllabus for all engineering branches, Computer, Civil, Electrical, Electronics, BCA, and BIT. Updated semester-wise curriculum.",
  keywords: [
    "PU Syllabus",
    "Purbanchal University Syllabus",
    "Engineering Syllabus Nepal",
    "PU BCA Syllabus",
    "PU BIT Syllabus",
    "BCT Syllabus Purbanchal",
    "BCE Syllabus Nepal",
    "Computer Engineering Syllabus PU",
    "Electrical Engineering Syllabus Nepal",
    "Electronics Syllabus PU Nepal",
    "PU Curriculum",
    "Syllabus Download Nepal",
    "Purbanchal University Curriculum",
    "BE Syllabus Nepal",
    "Semester Syllabus PU",
    "Engineering Syllabus Download",
  ],
  alternates: { canonical: "/syllabus" },
  openGraph: {
    title: "Syllabus | PuNotes",
    description:
      "Official Purbanchal University syllabus for all branches and semesters.",
    url: "https://punotes.vercel.app/syllabus",
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PU Syllabus All Branches | PuNotes",
    description:
      "Download official Purbanchal University syllabus for Computer, Civil, Electrical, Electronics, BCA, BIT.",
  },
  robots: { index: true, follow: true },
};

const CACHE_KEY = "syllabus:all";
export const revalidate = 3600;

async function getSyllabus(page = 0, limit = 48) {
  const cacheKey = `${CACHE_KEY}:${page}:${limit}`;
  const rows = await getCachedOrSet(
    cacheKey,
    () =>
      prisma.syllabus.findMany({
        select: { id: true, branch: true, semester: true, url: true, fileSize: true, createdAt: true },
        orderBy: { createdAt: "asc" },
        take: limit,
        skip: page * limit,
      }),
    { expire: 3600 }
  );
  // Resolve contributors after reading cached base rows so old cache entries
  // stay valid and profile updates never require storing Stack IDs publicly.
  return attachPublicContributors(
    "SYLLABUS",
    Array.isArray(rows) ? rows : []
  );
}

export default async function SyllabusPage() {
  const syllabusData = await getSyllabus();

  return (
    <>
      <div className="mb-8">
        <PageHeader
          title="Syllabus"
          description="Official syllabus for all branches and semesters."
        />
      </div>

      <QueryProvider>
        <FavoritesProvider>
          <Suspense fallback={null}>
            <SyllabusClient initialData={syllabusData} />
          </Suspense>
        </FavoritesProvider>
      </QueryProvider>
    </>
  );
}
