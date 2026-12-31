import { Suspense } from "react";
import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getCachedOrSet } from "@/lib/cache";
import { attachPublicContributors } from "@/lib/publicLinks";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { FavoritesProvider } from "@/hooks/useFavorites";
import { SearchPYQClient as PyqsClient } from "./pyqs-client";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Past Year Questions – Purbanchal University PYQs",
  description:
    "Download previous year question papers (PYQs) for Purbanchal University, all branches and semesters covered. Computer Engineering, Civil, Electrical, BCA, BIT and more.",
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
  alternates: { canonical: "/pyqs" },
  openGraph: {
    title: "Past Year Questions | PuNotes",
    description:
      "Free PYQ downloads for all Purbanchal University branches and semesters.",
    url: "https://punotes.vercel.app/pyqs",
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PU Past Year Questions | PuNotes",
    description:
      "Download free previous year question papers for Purbanchal University, all branches and semesters.",
  },
  robots: { index: true, follow: true },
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
