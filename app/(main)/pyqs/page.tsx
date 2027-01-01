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
import { SearchPYQClient as PyqsClient } from "./pyqs-client";

export const revalidate = 3600;

const PAGE_TITLE = "Past Year Questions – Purbanchal University PYQs";
const PAGE_DESCRIPTION =
  "Download previous year question papers (PYQs) for Purbanchal University, all branches and semesters covered. Computer Engineering, Civil, Electrical, BCA, BIT and more.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "PU PYQs",
    "Purbanchal University Past Questions",
    "PU Previous Year Papers",
    "Engineering Question Papers Nepal",
    "BCT PYQ Purbanchal",
    "BCE PYQ Nepal",
    "Computer PYQ PU Nepal",
    "Electrical PYQ Purbanchal",
    "BCA PYQ Nepal",
    "BIT PYQ Purbanchal",
    "PU Exam Papers Nepal",
    "Past Papers Download Nepal",
    "PU Question Bank",
    "Engineering Exam Papers Nepal",
    "PU Mid Term Papers",
    "PU Final Year Papers",
    "Semester Papers PU Nepal",
  ],
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  alternates: { canonical: "/pyqs" },
  openGraph: {
    title: "Past Year Questions | PuNotes",
    description:
      "Free PYQ downloads for all Purbanchal University branches and semesters.",
    url: `${SITE_URL}/pyqs`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "PU Past Year Questions | PuNotes",
    description:
      "Download free previous year question papers for Purbanchal University, all branches and semesters.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
};

const CACHE_KEY = "pyqs:all";

async function getPYQs() {
  const rows = await getCachedOrSet(
    CACHE_KEY,
    () =>
      prisma.pYQ.findMany({
        select: {
          id: true,
          semester: true,
          year: true,
          branch: true,
          fileSize: true,
          url: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
    { expire: 86400 }
  );
  return attachPublicContributors("PYQ", Array.isArray(rows) ? rows : []);
}

export default async function PyqsPage() {
  const pyqsData = await getPYQs();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbListJsonLd([
            { name: "Home", path: "/" },
            { name: "Past Questions", path: "/pyqs" },
          ]),
          collectionPageJsonLd({
            name: PAGE_TITLE,
            description: PAGE_DESCRIPTION,
            path: "/pyqs",
            items: pyqsData.map((item) => ({
              name: `Semester ${item.semester} · ${item.branch} (${item.year})`,
              url: `${absoluteUrl("/pyqs")}#resource-${item.id}`,
            })),
          }),
        ]}
      />
      <div className="mb-8">
        <PageHeader
          title="Past Questions"
          description="Previous year question papers for all branches and semesters."
        />
      </div>

      <QueryProvider>
        <FavoritesProvider>
          <Suspense fallback={null}>
            <PyqsClient initialData={pyqsData} />
          </Suspense>
        </FavoritesProvider>
      </QueryProvider>
    </>
  );
}
