import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { AdSlot } from "@/components/ads/AdSlot";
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
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { ResourceGrid } from "@/components/shared/ResourceCard";
import { FavoritesProvider } from "@/hooks/useFavorites";
import { ResourceRequestCta } from "@/components/subjects/RequestCta";
import { SubjectNoteCard } from "@/components/subjects/ResourceCards";
import { SubjectSectionHeading } from "@/components/subjects/SectionHeading";
import { SharedResourcesSections } from "@/components/subjects/SharedResources";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
  NOINDEX_ROBOTS,
  absoluteUrl,
  breadcrumbListJsonLd,
  collectionPageJsonLd,
} from "@/lib/seo";
import {
  semesterSubjectsHref,
  subjectHref,
} from "@/lib/subjects";
import { getSubjectHub } from "@/lib/subjectsServer";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string; semester: string; subject: string }>;
}): Promise<Metadata> {
  const { branch, semester, subject } = await params;
  const hub = await getSubjectHub(branch, semester, subject);

  if (!hub) {
    return {
      title: "Subject Not Found",
      description: "The requested subject hub could not be found.",
      robots: NOINDEX_ROBOTS,
    };
  }

  const canonical = subjectHref(hub.branch, hub.semester, hub.subject.slug);
  const title = `${hub.subject.label} – ${hub.branch} Semester ${hub.semester} Notes, Syllabus & PYQs`;
  const description = `Study ${hub.subject.label} for ${hub.branch} Semester ${hub.semester} at Purbanchal University. Download ${hub.notes.length} note${hub.notes.length === 1 ? "" : "s"}${
    hub.syllabus.length > 0 ? ", syllabus" : ""
  }${hub.pyqs.length > 0 ? ", and past questions" : ""}. Free PDF resources.`;

  return {
    title,
    description,
    keywords: [
      `${hub.subject.label} Notes`,
      `${hub.subject.label} ${hub.branch}`,
      `${hub.subject.label} Semester ${hub.semester}`,
      `${hub.subject.label} Syllabus`,
      `${hub.subject.label} PYQs`,
      `${hub.branch} Semester ${hub.semester} ${hub.subject.label}`,
      "Purbanchal University",
      "PU Notes",
      "PU Syllabus",
      "PU Past Questions",
    ],
    alternates: { canonical },
    openGraph: {
      title: `${hub.subject.label} – ${hub.branch} Semester ${hub.semester} | PuNotes`,
      description,
      url: absoluteUrl(canonical),
      siteName: "PuNotes",
      locale: "en_US",
      type: "website",
      images: DEFAULT_OG_IMAGES,
    },
    twitter: {
      card: "summary_large_image",
      title: `${hub.subject.label} Notes & PYQs | PuNotes`,
      description,
      images: DEFAULT_TWITTER_IMAGES,
    },
    robots: INDEXABLE_ROBOTS,
  };
}

export default async function SubjectHubPage({
  params,
}: {
  params: Promise<{ branch: string; semester: string; subject: string }>;
}) {
  const { branch, semester, subject } = await params;
  const hub = await getSubjectHub(branch, semester, subject);
  if (!hub) notFound();

  const canonical = subjectHref(hub.branch, hub.semester, hub.subject.slug);
  const semesterHref = semesterSubjectsHref(hub.branch, hub.semester);
  const pageTitle = `${hub.subject.label} – ${hub.branch} Semester ${hub.semester} Notes, Syllabus & PYQs`;
  const pageDescription = `Notes, semester-wide syllabus, and past questions for ${hub.subject.label} in ${hub.branch} Semester ${hub.semester} at Purbanchal University.`;

  return (
    <QueryProvider>
      <FavoritesProvider>
        <JsonLd
          data={[
            breadcrumbListJsonLd([
              { name: "Home", path: "/" },
              { name: "Subjects", path: "/subjects" },
              {
                name: `${hub.branch} Semester ${hub.semester}`,
                path: semesterHref,
              },
              { name: hub.subject.label, path: canonical },
            ]),
            collectionPageJsonLd({
              name: pageTitle,
              description: pageDescription,
              path: canonical,
              items: hub.notes.map((note) => ({
                name: note.name,
                url: `${absoluteUrl(canonical)}#resource-${note.id}`,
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
              <BreadcrumbLink asChild>
                <Link href="/subjects">Subjects</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={semesterHref}>
                  {hub.branch} &middot; Semester {hub.semester}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{hub.subject.label}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <PageHeader
          eyebrow={`${hub.branch} · Semester ${hub.semester}`}
          title={hub.subject.label}
          description={`${hub.notes.length} note${hub.notes.length === 1 ? "" : "s"} for ${hub.subject.label}, plus semester-wide syllabus and past questions shared across ${hub.branch} Semester ${hub.semester}.`}
          action={
            <Button asChild variant="outline" size="sm">
              <Link href={semesterHref}>All semester subjects</Link>
            </Button>
          }
          className="mb-8"
        />

        <section aria-labelledby="subject-notes-heading" className="mb-12">
          <SubjectSectionHeading
            id="subject-notes-heading"
            title="Notes"
            description={`Study notes and materials for ${hub.subject.label}.`}
          />
          <ResourceGrid>
            {hub.notes.map((note) => (
              <SubjectNoteCard key={note.id} note={note} />
            ))}
          </ResourceGrid>
        </section>

        <SharedResourcesSections
          branch={hub.branch}
          semester={hub.semester}
          pyqs={hub.pyqs}
          syllabus={hub.syllabus}
          readmes={hub.readmes}
        />

        <AdSlot placement="article" className="mt-10" />

        {hub.relatedSubjects.length > 0 ? (
          <section aria-labelledby="related-subjects-heading" className="mt-12">
            <SubjectSectionHeading
              id="related-subjects-heading"
              title="Related subjects"
              description={`Other subjects in ${hub.branch}, Semester ${hub.semester}.`}
              action={
                <Button asChild variant="ghost" size="sm" className="h-8">
                  <Link href={semesterHref}>
                    View all
                    <ArrowRight
                      className="ml-1.5 size-3.5"
                      aria-hidden="true"
                    />
                  </Link>
                </Button>
              }
            />
            <div className="flex flex-wrap gap-2">
              {hub.relatedSubjects.map((related) => (
                <Link
                  key={related.slug}
                  href={subjectHref(
                    hub.branch,
                    hub.semester,
                    related.slug
                  )}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium text-foreground shadow-xs transition-[border-color,background-color,color] duration-150 outline-none hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {related.label}
                  <span className="text-xs font-normal text-muted-foreground tabular-nums">
                    {related.count}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <ResourceRequestCta
          branch={hub.branch}
          semester={hub.semester}
          subject={hub.subject.label}
          className="mt-10"
        />
      </FavoritesProvider>
    </QueryProvider>
  );
}
