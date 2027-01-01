import { Suspense } from "react";
import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getCachedOrSet } from "@/lib/cache";
import { attachPublicContributors } from "@/lib/publicLinks";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { FavoritesProvider } from "@/hooks/useFavorites";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
  absoluteUrl,
  breadcrumbListJsonLd,
  collectionPageJsonLd,
} from "@/lib/seo";
import { MAIN_SITE_URL, PERSON_NAME, SITE_URL } from "@/lib/site";
import { SearchSyllabusClient as SyllabusClient } from "./syllabus-client";

const PAGE_TITLE = "Syllabus – Purbanchal University Complete Syllabus";
const PAGE_DESCRIPTION =
  "Browse and download the official Purbanchal University syllabus for all engineering branches, Computer, Civil, Electrical, Electronics, BCA, and BIT. Updated semester-wise curriculum.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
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
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  alternates: { canonical: "/syllabus" },
  openGraph: {
    title: "Syllabus | PuNotes",
    description:
      "Official Purbanchal University syllabus for all branches and semesters.",
    url: `${SITE_URL}/syllabus`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "PU Syllabus All Branches | PuNotes",
    description:
      "Download official Purbanchal University syllabus for Computer, Civil, Electrical, Electronics, BCA, BIT.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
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
      <JsonLd
        data={[
          breadcrumbListJsonLd([
            { name: "Home", path: "/" },
            { name: "Syllabus", path: "/syllabus" },
          ]),
          collectionPageJsonLd({
            name: PAGE_TITLE,
            description: PAGE_DESCRIPTION,
            path: "/syllabus",
            items: syllabusData.map((item) => ({
              name: `Semester ${item.semester} · ${item.branch}`,
              url: `${absoluteUrl("/syllabus")}#resource-${item.id}`,
            })),
          }),
        ]}
      />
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
