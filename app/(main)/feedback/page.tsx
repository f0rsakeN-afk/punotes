import { Metadata } from "next";
import { QueryProvider } from "@/components/shared/QueryProvider";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  NOINDEX_ROBOTS,
} from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import FeedbackPage from "./feedback-client";

export const metadata: Metadata = {
  title: "Feedback",
  description:
    "Share your suggestions, report issues, or send us your thoughts. Help us improve PuNotes for the entire Purbanchal University student community.",
  alternates: { canonical: "/feedback" },
  openGraph: {
    title: "Share Feedback",
    description:
      "Your feedback helps us improve. Tell us what you think about PuNotes.",
    url: `${SITE_URL}/feedback`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "Share Feedback | PuNotes",
    description:
      "Your feedback helps us improve. Tell us what you think about PuNotes.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: NOINDEX_ROBOTS,
};

export default function Feedback() {
  return (
    <QueryProvider>
      <FeedbackPage />
    </QueryProvider>
  );
}
