import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Layers } from "lucide-react";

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
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { FavoritesProvider } from "@/hooks/useFavorites";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { ResourceRequestCta } from "@/components/subjects/RequestCta";
import { SubjectSectionHeading } from "@/components/subjects/SectionHeading";
import { SharedResourcesSections } from "@/components/subjects/SharedResources";
import {
  normalizeAcademicBranch,
  normalizeAcademicSemester,
  requestHrefForPreference,
} from "@/lib/academicOptions";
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
  canonicalBranchLabel,
  normalizeSemesterLabel,
  semesterSubjectsHref,
  subjectHref,
} from "@/lib/subjects";
import { getSemesterOverview } from "@/lib/subjectsServer";

export const revalidate = 3600;

function fallbackBranch(branch: string): string {
  return canonicalBranchLabel(branch);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string; semester: string }>;
}): Promise<Metadata> {
  const { branch, semester } = await params;
  const overview = await getSemesterOverview(branch, semester);

  if (!overview) {
    const label = fallbackBranch(branch);
    const cleanSemester = normalizeSemesterLabel(semester);
    return {
      title: `${label || "Branch"} Semester ${cleanSemester || ""} Subjects`.trim(),
      description: "The requested semester subjects page could not be found.",
      robots: NOINDEX_ROBOTS,
    };
  }

  const canonical = semesterSubjectsHref(overview.branch, overview.semester);
  const subjectCount = overview.subjects.length;
  const resourceBits = [
    overview.totalNotes > 0
      ? `${overview.totalNotes} note${overview.totalNotes === 1 ? "" : "s"}`
      : null,
    overview.syllabus.length > 0 ? "syllabus" : null,
    overview.pyqs.length > 0 ? "past questions" : null,
  ].filter(Boolean);
  const title = `${overview.branch} Semester ${overview.semester} Subjects, Notes & PYQs`;
  const description = `Explore ${subjectCount} subject${subjectCount === 1 ? "" : "s"} for ${overview.branch} Semester ${overview.semester} at Purbanchal University. ${
    resourceBits.length > 0 ? `Includes ${resourceBits.join(", ")}.` : "Free study resources."
  }`.trim();

  return {
    title,
    description,
    keywords: [
      `${overview.branch} Semester ${overview.semester} Subjects`,
      `${overview.branch} Semester ${overview.semester} Notes`,
      `${overview.branch} Semester ${overview.semester} Syllabus`,
      `${overview.branch} Semester ${overview.semester} PYQs`,
      `Purbanchal University ${overview.branch}`,
      "PU Notes",
      "PU Syllabus",
      "PU PYQs",
    ],
    alternates: { canonical },
    openGraph: {
      title: `${overview.branch} Semester ${overview.semester} Subjects | PuNotes`,
      description,
      url: absoluteUrl(canonical),
      siteName: "PuNotes",
      locale: "en_US",
      type: "website",
      images: DEFAULT_OG_IMAGES,
    },
    twitter: {
      card: "summary_large_image",
      title: `${overview.branch} S${overview.semester} Subjects | PuNotes`,
      description,
      images: DEFAULT_TWITTER_IMAGES,
    },
    robots: INDEXABLE_ROBOTS,
  };
}

export default async function SemesterSubjectsPage({
  params,
}: {
  params: Promise<{ branch: string; semester: string }>;
}) {
  const { branch, semester } = await params;
  const overview = await getSemesterOverview(branch, semester);
  if (!overview) notFound();

  const branchLabel = String(overview.branch).trim();
  const normalizedBranch = normalizeAcademicBranch(branchLabel);
  const normalizedSemester = normalizeAcademicSemester(overview.semester);
  const requestNotesHref = requestHrefForPreference({
    ...(normalizedBranch ? { branch: normalizedBranch } : {}),
    ...(normalizedSemester ? { semester: normalizedSemester } : {}),
    type: "NOTES",
  });
  const canonical = semesterSubjectsHref(overview.branch, overview.semester);
  const pageTitle = `${overview.branch} Semester ${overview.semester} Subjects`;
  const pageDescription = `Subjects, notes, syllabus, and past questions for ${overview.branch} Semester ${overview.semester} at Purbanchal University.`;

  return (
    <QueryProvider>
      <FavoritesProvider>
        <JsonLd
          data={[
            breadcrumbListJsonLd([
              { name: "Home", path: "/" },
              { name: "Subjects", path: "/subjects" },
              { name: pageTitle, path: canonical },
            ]),
            collectionPageJsonLd({
              name: pageTitle,
              description: pageDescription,
              path: canonical,
              items: overview.subjects.map((subject) => ({
                name: subject.label,
                url: absoluteUrl(
                  subjectHref(overview.branch, overview.semester, subject.slug)
                ),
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
              <BreadcrumbPage>
                {overview.branch} &middot; Semester {overview.semester}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <PageHeader
          eyebrow={overview.branch}
          title={`Semester ${overview.semester} Subjects`}
          description={
            overview.subjects.length > 0
              ? `${overview.subjects.length} subject${overview.subjects.length === 1 ? "" : "s"} with ${overview.totalNotes} note${overview.totalNotes === 1 ? "" : "s"}, plus semester-wide syllabus and past questions.`
              : "Semester-wide resources for this branch and semester."
          }
          action={
            <Button asChild variant="outline" size="sm">
              <Link
                href={`/pdfs/${encodeURIComponent(overview.branch)}/${encodeURIComponent(overview.semester)}`}
              >
                All notes
              </Link>
            </Button>
          }
          className="mb-8"
        />

        {overview.subjects.length > 0 ? (
          <section aria-labelledby="subjects-heading" className="mb-12">
            <SubjectSectionHeading
              id="subjects-heading"
              title="Subjects"
              description={`Choose a subject to see its notes, semester-wide syllabus, and past questions.`}
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {overview.subjects.map((subject) => (
                <Link
                  key={subject.slug}
                  href={subjectHref(
                    overview.branch,
                    overview.semester,
                    subject.slug
                  )}
                  className="group flex min-h-24 items-start gap-3 rounded-xl border border-border bg-card p-5 shadow-xs transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:bg-muted/20 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15"
                  >
                    <Layers className="size-4" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-heading text-[0.95rem] leading-snug font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                      {subject.label}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {subject.count} note{subject.count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <ArrowRight
                    className="mt-1 size-4 shrink-0 text-muted-foreground/50 transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        ) : (
          <EmptyState
            icon={<BookOpen className="size-6" aria-hidden="true" />}
            title="No subjects yet"
            description="Notes have not been categorized for this semester yet. Semester-wide resources below may still help."
            action={
              <Button asChild size="sm">
                <Link href={requestNotesHref}>Request notes</Link>
              </Button>
            }
            className="mb-10"
          />
        )}

        <SharedResourcesSections
          branch={overview.branch}
          semester={overview.semester}
          pyqs={overview.pyqs}
          syllabus={overview.syllabus}
          readmes={overview.readmes}
        />

        <AdSlot placement="listing" className="mt-10" />

        <ResourceRequestCta
          branch={overview.branch}
          semester={overview.semester}
          className="mt-10"
        />
      </FavoritesProvider>
    </QueryProvider>
  );
}
