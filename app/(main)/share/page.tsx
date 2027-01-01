import { Metadata } from "next";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { getAboutStats } from "@/lib/stats";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
} from "@/lib/seo";
import { MAIN_SITE_URL, PERSON_NAME, SITE_URL } from "@/lib/site";
import ShareClient from "./share-client";

export const metadata: Metadata = {
  title: "Share Resources",
  description: "Share study resources with the PuNotes community by submitting a Google Drive or Docs link",
  keywords: [
    "PuNotes Share",
    "Upload Notes PU",
    "Contribute Study Materials",
    "Share PYQs Purbanchal",
    "Upload Syllabus Nepal",
    "f0rsakeN-afk",
  ],
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  alternates: { canonical: "/share" },
  openGraph: {
    title: "Share Resources",
    description: "Help the PU community by sharing study materials. Submit a Google Drive or Docs link.",
    url: `${SITE_URL}/share`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "Share Resources",
    description: "Help the PU community by sharing study materials.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
};

const branches = [
  "Computer Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Electronics and Communication",
  "BCA",
  "BIT",
];

export default async function SharePage() {
  // Server-render the counters so the form never jumps down when stats arrive.
  const stats = await getAboutStats();

  return (
    <QueryProvider>
      <ShareClient branches={branches} stats={stats} />
    </QueryProvider>
  );
}
