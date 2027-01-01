import { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
  breadcrumbListJsonLd,
  collectionPageJsonLd,
} from "@/lib/seo";
import { MAIN_SITE_URL, PERSON_NAME, SITE_URL } from "@/lib/site";
import BranchesPage from "./pdfs-client";

export const revalidate = 3600;

const BRANCHES = [
  "Computer Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Electronics and Communication",
  "BCA",
  "BIT",
];

const PAGE_TITLE = "Notes & PDFs – Purbanchal University Study Materials";
const PAGE_DESCRIPTION =
  "Browse and download free study materials for Purbanchal University, Computer, Civil, Electrical, Electronics Engineering, BCA, BIT. Semester-wise notes and PDF resources.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "PU Notes PDF",
    "Purbanchal University Engineering Notes",
    "PU Study Material",
    "Nepal Engineering Notes Download",
    "BCT Notes Purbanchal",
    "BCE Notes Purbanchal",
    "BE Computer Notes Nepal",
    "BCA Notes Download Nepal",
    "BIT Notes Purbanchal University",
    "PU Civil Engineering Notes",
    "PU Electrical Notes PDF",
    "Electronics Notes PU",
    "Engineering Study Materials Nepal",
    "Semester Notes PU Nepal",
  ],
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  alternates: { canonical: "/pdfs" },
  openGraph: {
    title: "Notes & PDFs | PuNotes",
    description:
      "Choose your branch and access free study notes for Purbanchal University.",
    url: `${SITE_URL}/pdfs`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "Free PU Notes & PDFs | PuNotes",
    description:
      "Download free engineering notes, study materials, and resources for Purbanchal University.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
};

export default function PdfsPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbListJsonLd([
            { name: "Home", path: "/" },
            { name: "Notes", path: "/pdfs" },
          ]),
          collectionPageJsonLd({
            name: PAGE_TITLE,
            description: PAGE_DESCRIPTION,
            path: "/pdfs",
            items: BRANCHES.map((branch) => ({
              name: branch,
              url: `${SITE_URL}/pdfs/${encodeURIComponent(branch)}`,
            })),
          }),
        ]}
      />
      <BranchesPage />
    </>
  );
}
