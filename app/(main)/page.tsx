import type { Metadata } from "next";
import { HomeSections } from "@/components/home/HomeSections";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
} from "@/lib/seo";
import { MAIN_SITE_URL, PERSON_NAME } from "@/lib/site";

// Stats and analytics remain cached independently via unstable_cache; the
// page reads the optional session to render the signed-in My Semester summary.

export const metadata: Metadata = {
  title: {
    absolute:
      "PuNotes by Naresh Rajbanshi | Purbanchal University Notes, Syllabus & PYQs",
  },
  description:
    "Free Purbanchal University (PU) notes, syllabus, previous year questions (PYQs), and academic resources for every branch and semester. Created by Naresh Rajbanshi.",
  keywords: [
    "PuNotes",
    "Purbanchal University Notes",
    "PU Notes PDF",
    "PU Syllabus",
    "PU PYQs",
    "Purbanchal University Previous Year Questions",
    "PU Engineering Notes",
    "BCT Notes",
    "BCE Notes",
    "BE Notes Nepal",
    "BCA Notes Nepal",
    "BIT Notes Nepal",
    "Purbanchal University Question Papers",
    "Free Engineering Notes Nepal",
    "PU Study Materials",
    "Semester Notes PU",
    "Naresh Rajbanshi",
    "PuNotes by Naresh Rajbanshi",
    "nareshrajbanshi.com.np",
  ],
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  creator: PERSON_NAME,
  alternates: { canonical: "/" },
  openGraph: {
    title: "PuNotes by Naresh Rajbanshi | Free PU Notes & Resources",
    description:
      "Access free study materials, syllabus, and past questions for Purbanchal University, all branches and semesters.",
    url: "https://notes.nareshrajbanshi.com.np",
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "PuNotes by Naresh Rajbanshi | Free PU Notes, Syllabus & PYQs",
    description:
      "Download free study materials, syllabus, and past year questions for Purbanchal University, all branches and semesters.",
    images: DEFAULT_TWITTER_IMAGES,
    creator: "@punotes",
  },
  robots: INDEXABLE_ROBOTS,
};

export default function Home() {
  return <HomeSections />;
}
