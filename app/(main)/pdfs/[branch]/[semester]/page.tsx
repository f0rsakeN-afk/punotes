import { Suspense } from "react";
import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getCachedOrSet, buildCacheKey } from "@/lib/cache";
import { attachPublicContributors } from "@/lib/publicLinks";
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
import { SearchNotesClient as NotesClient } from "./notes-client";

export const revalidate = 3600;

const branches = [
  "Computer Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Electronics and Communication",
  "BCA",
  "BIT",
];

export function generateStaticParams() {
  return branches.flatMap((branch) =>
    Array.from({ length: 8 }, (_, i) => ({
      // Next.js encodes path segments for us. Passing pre-encoded values here
      // makes the prerendered params double-encoded, which breaks the DB lookup.
      branch,
      semester: String(i + 1),
    }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string; semester: string }>;
}): Promise<Metadata> {
  const { branch, semester } = await params;
  const decodedBranch = decodeURIComponent(branch).replace(/-/g, " ");

  return {
    title: `${decodedBranch} Semester ${semester} Notes`,
    description: `Download free study notes for ${decodedBranch}, Semester ${semester} at Purbanchal University. Access PDF resources for all subjects, completely free.`,
    keywords: [
      `${decodedBranch} Semester ${semester} Notes`,
      `${decodedBranch} Notes PDF`,
      `Purbanchal University Semester ${semester}`,
      `PU ${decodedBranch} Study Material`,
      `Engineering ${semester} Semester Notes`,
      `Free Notes Download Nepal`,
      `${decodedBranch} Subject Notes`,
      `PU Exam Preparation Materials`,
    ],
    alternates: { canonical: `/pdfs/${encodeURIComponent(decodedBranch)}/${semester}` },
    authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
    openGraph: {
      title: `${decodedBranch} Semester ${semester} Notes`,
      description: `Access all notes for ${decodedBranch} Semester ${semester}, Purbanchal University.`,
      url: `${SITE_URL}/pdfs/${encodeURIComponent(decodedBranch)}/${semester}`,
      siteName: "PuNotes",
      locale: "en_US",
      type: "website",
      images: DEFAULT_OG_IMAGES,
    },
    twitter: {
      card: "summary_large_image",
      title: `${decodedBranch} S${semester} Notes`,
      description: `Free ${decodedBranch} Semester ${semester} study notes, Purbanchal University.`,
      images: DEFAULT_TWITTER_IMAGES,
    },
    robots: INDEXABLE_ROBOTS,
  };
}

async function getNotes(branch: string, semester: string) {
  const decodedBranch = decodeURIComponent(branch).replace(/-/g, " ");
  const cacheKey = buildCacheKey("pdfs", decodedBranch, semester);

  const rows = await getCachedOrSet(
    cacheKey,
    () =>
      prisma.notes.findMany({
        where: {
          branch: {
            contains: decodedBranch,
            mode: "insensitive",
          },
          semester: semester,
        },
        select: {
          id: true,
          name: true,
          subject: true,
          fileSize: true,
          url: true,
          createdAt: true,
          semester: true,
          branch: true,
        },
        orderBy: { createdAt: "asc" },
      }),
    { expire: 86400 }
  );
  return attachPublicContributors("NOTES", Array.isArray(rows) ? rows : []);
}

export default async function NotesPage({
  params,
}: {
  params: Promise<{ branch: string; semester: string }>;
}) {
  const { branch, semester } = await params;
  const notesData = await getNotes(branch, semester);
  const decodedBranch = decodeURIComponent(branch).replace(/-/g, " ");
  const formattedBranch = decodedBranch.replace(/\b\w/g, (c) => c.toUpperCase());
  const path = `/pdfs/${encodeURIComponent(decodedBranch)}/${encodeURIComponent(semester)}`;
  const pageTitle = `${formattedBranch} Semester ${semester} Notes`;

  return (
    <>
      <JsonLd
        data={[
          breadcrumbListJsonLd([
            { name: "Home", path: "/" },
            { name: "Notes", path: "/pdfs" },
            {
              name: formattedBranch,
              path: `/pdfs/${encodeURIComponent(decodedBranch)}`,
            },
            { name: `Semester ${semester}`, path },
          ]),
          collectionPageJsonLd({
            name: pageTitle,
            description: `Download free study notes for ${decodedBranch}, Semester ${semester} at Purbanchal University.`,
            path,
            items: notesData.map((note) => ({
              name: note.name,
              url: `${absoluteUrl(path)}#resource-${note.id}`,
            })),
          }),
        ]}
      />
      <QueryProvider>
        <FavoritesProvider>
          <Suspense fallback={null}>
            <NotesClient initialData={notesData} />
          </Suspense>
        </FavoritesProvider>
      </QueryProvider>
    </>
  );
}
