import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { getCurrentUser } from "@/lib/auth";
import { studyPreferenceFromUser } from "@/lib/academicOptions";
import {
  parseResourceRequestPrefill,
  type ResourceRequestPrefill,
} from "@/lib/resourceRequests";
import RequestsClient from "./requests-client";

export const metadata: Metadata = {
  title: "Request a Resource",
  description:
    "Can't find notes, syllabus, or past questions for your branch and semester? Request a resource and help us prioritize what PuNotes adds next.",
  alternates: { canonical: "/requests" },
  openGraph: {
    title: "Request a Resource | PuNotes",
    description:
      "Tell us which notes, syllabus, or past questions you need for your Purbanchal University semester.",
    url: "https://punotes.vercel.app/requests",
    type: "website",
  },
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
