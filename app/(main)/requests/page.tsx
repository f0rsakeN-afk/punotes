import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { getCurrentUser } from "@/lib/auth";
import { studyPreferenceFromUser } from "@/lib/academicOptions";
import {
  parseResourceRequestPrefill,
  type ResourceRequestPrefill,
} from "@/lib/resourceRequests";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
} from "@/lib/seo";
import { MAIN_SITE_URL, PERSON_NAME, SITE_URL } from "@/lib/site";
import RequestsClient from "./requests-client";

export const metadata: Metadata = {
  title: "Request a Resource",
  description:
    "Can't find notes, syllabus, or past questions for your branch and semester? Request a resource and help us prioritize what PuNotes adds next.",
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  alternates: { canonical: "/requests" },
  openGraph: {
    title: "Request a Resource | PuNotes",
    description:
      "Tell us which notes, syllabus, or past questions you need for your Purbanchal University semester.",
    url: `${SITE_URL}/requests`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "Request a Resource | PuNotes",
    description:
      "Tell us which notes, syllabus, or past questions you need for your Purbanchal University semester.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
};

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const queryPrefill = parseResourceRequestPrefill(params);
  const currentUser = await getCurrentUser();
  const userPreference = studyPreferenceFromUser(currentUser);

  const prefill: ResourceRequestPrefill = {
    ...queryPrefill,
    branch: queryPrefill.branch ?? userPreference?.branch,
    semester: queryPrefill.semester ?? userPreference?.semester,
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Resource requests"
        title="Request a resource"
        description="Missing a subject, syllabus, or past question paper? Tell us what you need. Requests help us decide what to add next."
        className="mb-8"
      />
      <RequestsClient
        initialPrefill={prefill}
        signedIn={Boolean(currentUser)}
      />
    </div>
  );
}
