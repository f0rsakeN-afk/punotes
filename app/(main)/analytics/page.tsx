import type { Metadata } from "next";
import { QueryProvider } from "@/components/shared/QueryProvider";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
} from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import AnalyticsClient from "./analytics-client";

export const metadata: Metadata = {
  title: "Analytics",
  description: "Track site performance and engagement.",
  alternates: { canonical: "/analytics" },
  openGraph: {
    title: "Analytics | PuNotes",
    description: "Public site performance and engagement analytics for PuNotes.",
    url: `${SITE_URL}/analytics`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "Analytics | PuNotes",
    description: "Public site performance and engagement analytics for PuNotes.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
};

export default function AnalyticsPage() {
  return (
    <QueryProvider>
      <AnalyticsClient />
    </QueryProvider>
  );
}
