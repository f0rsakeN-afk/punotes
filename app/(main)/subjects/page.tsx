import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SubjectsDirectoryClient } from "@/components/subjects/SubjectsDirectoryClient";
import { requestHrefForPreference } from "@/lib/academicOptions";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
  breadcrumbListJsonLd,
  collectionPageJsonLd,
} from "@/lib/seo";
import { MAIN_SITE_URL, PERSON_NAME, SITE_URL } from "@/lib/site";
import { getSubjectDirectory } from "@/lib/subjectsServer";

export const revalidate = 3600;

const SUBJECTS_TITLE = "Subjects – Purbanchal University Notes, Syllabus & PYQs";
const SUBJECTS_DESCRIPTION =
  "Browse Purbanchal University subjects by branch and semester. Find notes, syllabus, and past questions in one place for every subject.";

export const metadata: Metadata = {
  title: SUBJECTS_TITLE,
  description: SUBJECTS_DESCRIPTION,
  keywords: [
    "PU Subjects",
    "Purbanchal University Subjects",
    "Subject-wise Notes PU",
    "PU Notes by Subject",
    "Purbanchal University Syllabus by Subject",
    "PU PYQs by Subject",
    "Engineering Subjects Nepal",
    "Computer Engineering Subjects PU",
    "Civil Engineering Subjects PU",
    "PU Exam Preparation",
  ],
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  alternates: { canonical: "/subjects" },
  openGraph: {
    title: "Subjects | PuNotes",
    description: SUBJECTS_DESCRIPTION,
    url: `${SITE_URL}/subjects`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "PU Subjects – Notes, Syllabus & PYQs | PuNotes",
    description: SUBJECTS_DESCRIPTION,
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
};

export default async function SubjectsPage() {
  const directory = await getSubjectDirectory();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbListJsonLd([
            { name: "Home", path: "/" },
            { name: "Subjects", path: "/subjects" },
          ]),
          collectionPageJsonLd({
            name: SUBJECTS_TITLE,
            description: SUBJECTS_DESCRIPTION,
            path: "/subjects",
            items: directory.branches.map((branch) => ({
              name: branch.branch,
            })),
          }),
        ]}
      />

      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Subjects</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PageHeader
        eyebrow="Subject hub"
        title="Subjects"
        description="Study notes, syllabus, and past questions organized by subject so you can find everything for a topic in one place."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={requestHrefForPreference({ type: "NOTES" })}>
              Request a subject
            </Link>
          </Button>
        }
        className="mb-8"
      />

      {directory.branches.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" aria-hidden="true" />}
          title="No subjects yet"
          description="Subjects will appear here as notes are uploaded for each branch and semester."
          action={
            <Button asChild size="sm">
              <Link href={requestHrefForPreference({ type: "NOTES" })}>
                Request notes
              </Link>
            </Button>
          }
        />
      ) : (
        <SubjectsDirectoryClient directory={directory} />
      )}
    </>
  );
}
