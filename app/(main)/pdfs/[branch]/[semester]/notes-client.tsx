"use client";

import { Suspense, useCallback, useDeferredValue, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, Eye, FileSearch, FileText, Filter, Layers, X } from "lucide-react";
import { useAuth } from "@/components/shared/AuthProvider";

import { Button } from "@/components/ui/button";
import { AdSlot } from "@/components/ads/AdSlot";
import { getDownloadUrl } from "@/utils/googleDrive";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { FilterChip } from "@/components/shared/FilterChip";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatFileSize, formatResourceDate } from "@/lib/resourceMeta";
import type { PublicUserProfile } from "@/lib/userProfile";
import {
  normalizeAcademicBranch,
  normalizeAcademicSemester,
  requestHrefForPreference,
} from "@/lib/academicOptions";
import {
  branchFromRouteParam,
  buildSubjectSummaries,
  canonicalBranchLabel,
  cleanSubjectLabel,
  normalizeSemesterLabel,
  semesterSubjectsHref,
  subjectHref,
  subjectSlug,
} from "@/lib/subjects";
import { trackUsageEvent } from "@/lib/usageClient";
import { resourceElementId } from "@/hooks/useFocusTarget";
import { FocusTargetSync } from "@/components/shared/FocusTargetSync";
import {
  ResourceCard,
  ResourceGrid,
  ResourceSkeleton,
} from "@/components/shared/ResourceCard";
import {
  CopyLinkButton,
  FavoriteButton,
  ShareButton,
} from "@/components/shared/ResourceButtons";

const PDFViewerDialog = dynamic(
  () => import("@/components/common/PDFViewerDialog").then((m) => m.PDFViewerDialog),
  {
    loading: () => (
      <Button
        size="sm"
        className="pointer-events-none h-9 sm:h-8"
        aria-hidden="true"
        tabIndex={-1}
      >
        <Eye data-icon="inline-start" className="size-3.5" aria-hidden="true" />
        View
      </Button>
    ),
  }
);

const AuthGateDialog = dynamic(
  () => import("@/components/common/AuthGateDialog").then((m) => m.AuthGateDialog),
  { loading: () => null }
);

interface NotesData {
  id: string;
  name: string;
  subject: string;
  fileSize: string;
  url: string;
  createdAt: Date | string;
  semester: string;
  branch: string;
  contributor: PublicUserProfile | null;
}

const subjectSlugOf = (note: NotesData) => subjectSlug(note.subject);

export function SearchNotesClient({
  initialData,
  isLoading,
}: {
  initialData: NotesData[];
  isLoading?: boolean;
}) {
  const { branch, semester } = useParams<{ branch: string; semester: string }>();
  const decodedBranch = decodeURIComponent(branch);
  const formattedBranch = decodedBranch
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const routeBranch = canonicalBranchLabel(branchFromRouteParam(branch));
  const routeSemester = normalizeSemesterLabel(semester);

  const [query, setQuery] = useState("");
  // Keep typing responsive while filtering a long semester list in the
  // background; the input value itself updates immediately.
  const deferredQuery = useDeferredValue(query);
  const [activeSubject, setActiveSubject] = useState<string | null>(null);
  const [authGateOpen, setAuthGateOpen] = useState(false);
  const [authGateMounted, setAuthGateMounted] = useState(false);
  const { user, isLoading: authLoading } = useAuth();
  const [focusHighlightId, setFocusHighlightId] = useState<string | null>(null);

  // Merge case and punctuation variants ("ai" and "AI", "CAD " and "CAD")
  // into one filter chip. Keep the variant used most often as its label.
  const subjects = useMemo(
    () => buildSubjectSummaries(initialData),
    [initialData]
  );
  const subjectLabels = useMemo(
    () => new Map(subjects.map((subject) => [subject.slug, subject.label])),
    [subjects]
  );

  const searchIndex = useMemo(
    () =>
      initialData.map((note) => {
        const slug = subjectSlugOf(note);
        const subjectLabel =
          subjectLabels.get(slug) ?? cleanSubjectLabel(note.subject);
        return {
          note,
          slug,
          subjectLabel,
          searchText: `${note.name} ${subjectLabel}`.toLowerCase(),
          tracking: {
            resourceType: "NOTES" as const,
            resourceId: note.id,
          },
        };
      }),
    [initialData, subjectLabels]
  );

  const filtered = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase();
    return searchIndex.filter((item) => {
      const matchesQuery =
        !normalizedQuery || item.searchText.includes(normalizedQuery);
      const matchesSubject =
        !activeSubject || item.slug === activeSubject;
      return matchesQuery && matchesSubject;
    });
  }, [searchIndex, deferredQuery, activeSubject]);

  const canonicalBranch = normalizeAcademicBranch(
    decodedBranch.replace(/-/g, " ")
  );
  const canonicalSemester = normalizeAcademicSemester(semester);
  const requestSubject = (
    query.trim() ||
    (activeSubject ? (subjectLabels.get(activeSubject) ?? "") : "")
  ).slice(0, 100);
  const requestHref = requestHrefForPreference({
    ...(canonicalBranch ? { branch: canonicalBranch } : {}),
    ...(canonicalSemester ? { semester: canonicalSemester } : {}),
    type: "NOTES",
    ...(requestSubject ? { subject: requestSubject } : {}),
  });

  const handleGatedAction = useCallback(
    (e: React.MouseEvent) => {
      if (!user && !authLoading) {
        e.preventDefault();
        e.stopPropagation();
        setAuthGateMounted(true);
        setAuthGateOpen(true);
      }
    },
    [user, authLoading]
  );

  return (
    <>
      <Suspense fallback={null}>
        <FocusTargetSync onFocus={setFocusHighlightId} />
      </Suspense>
      {authGateMounted ? (
        <AuthGateDialog
          open={authGateOpen}
          onOpenChange={setAuthGateOpen}
          resourceLabel="notes"
        />
      ) : null}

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
              <Link href="/pdfs">Notes</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={`/pdfs/${branch}`}>{formattedBranch}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Semester {semester}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PageHeader
        eyebrow={formattedBranch}
        title={`Semester ${semester}`}
        description={
          initialData.length > 0
            ? `${initialData.length} file${initialData.length !== 1 ? "s" : ""} for this semester.`
            : "Notes and study materials for this semester."
        }
        className="mb-8"
      />

      <div className="frame-line-bottom mb-8 flex flex-col gap-3 pb-6">
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or subject…"
          aria-label="Search notes by name or subject"
        />

        <div className="scrollbar-hide -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {subjects.length > 0 && (
            <FilterChip active={!activeSubject} onClick={() => setActiveSubject(null)}>
              <Filter className="size-3" aria-hidden="true" />
              All
            </FilterChip>
          )}
          {subjects.map((subject) => (
            <FilterChip
              key={subject.slug}
              active={activeSubject === subject.slug}
              onClick={() =>
                setActiveSubject(
                  activeSubject === subject.slug ? null : subject.slug
                )
              }
            >
              {subject.label}
            </FilterChip>
          ))}
          <Link
            href={semesterSubjectsHref(routeBranch, routeSemester)}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-3.5 text-[0.8125rem] font-medium text-primary transition-[background-color,border-color] duration-150 outline-none hover:border-primary/40 hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/40 sm:h-9"
          >
            <Layers className="size-3.5" aria-hidden="true" />
            Subject hubs
          </Link>
        </div>
      </div>

      {activeSubject && (
        <div className="mb-6 flex flex-wrap items-center gap-2" role="status" aria-live="polite">
          <span className="text-xs text-muted-foreground">Filtered by:</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 py-0.5 pr-1 pl-2 text-xs font-medium text-primary">
            {subjectLabels.get(activeSubject) ?? activeSubject}
            <button
              type="button"
              onClick={() => setActiveSubject(null)}
              aria-label="Clear subject filter"
              className="relative grid size-4 place-items-center rounded-full transition-colors outline-none after:absolute after:-inset-2 hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
          <span className="text-xs text-muted-foreground">
            {filtered.length} result{filtered.length !== 1 ? "s" : ""}
          </span>
          <Link
            href={subjectHref(routeBranch, routeSemester, activeSubject)}
            className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary transition-colors outline-none hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            Open subject hub
          </Link>
        </div>
      )}

      {isLoading ? (
        <ResourceGrid>
          {Array.from({ length: 6 }).map((_, i) => (
            <ResourceSkeleton key={i} withFavorite />
          ))}
        </ResourceGrid>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="size-6" aria-hidden="true" />}
          title="No notes found"
          description={
            query || activeSubject
              ? "Nothing matches your current search and filters."
              : "Notes for this semester will appear here once they are uploaded."
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {query || activeSubject ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setActiveSubject(null);
                  }}
                >
                  Clear filters
                </Button>
              ) : null}
              <Button
                asChild
                size="sm"
                variant={query || activeSubject ? "outline" : "default"}
              >
                <Link href={requestHref}>Request this resource</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <ResourceGrid>
          {filtered.map(({ note, slug: noteSubjectSlug, subjectLabel: noteSubjectLabel, tracking }) => {
            return (
            <ResourceCard
              key={note.id}
              id={resourceElementId(note.id)}
              highlighted={focusHighlightId === note.id}
              icon={FileText}
              title={note.name}
              subtitle={
                <Link
                  href={subjectHref(
                    routeBranch,
                    routeSemester,
                    noteSubjectSlug
                  )}
                  className="rounded-sm underline-offset-2 transition-colors outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {noteSubjectLabel}
                </Link>
              }
              meta={
                <>
                  {formatFileSize(note.fileSize)} &middot;{" "}
                  {formatResourceDate(note.createdAt)}
                </>
              }
              contributor={note.contributor}
              topRight={<FavoriteButton itemId={note.id} type="NOTES" />}
              actions={
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  onClick={handleGatedAction}
                  role="group"
                  aria-label="Note actions"
                >
                  {authLoading ? (
                    <div
                      className="flex items-center gap-1.5"
                      aria-hidden="true"
                    >
                      <span className="h-9 w-16 animate-pulse rounded-lg bg-muted sm:h-8" />
                      <span className="h-9 w-24 animate-pulse rounded-lg bg-muted sm:h-8" />
                    </div>
                  ) : user ? (
                    <>
                      <PDFViewerDialog
                        url={note.url}
                        title={note.name}
                        tracking={tracking}
                      />
                      <Button variant="outline" size="sm" className="h-9 sm:h-8" asChild>
                        <a
                          href={getDownloadUrl(note.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          onClick={() =>
                            trackUsageEvent("OUTBOUND_OPEN", tracking)
                          }
                        >
                          Download
                        </a>
                      </Button>
                      <CopyLinkButton url={note.url} tracking={tracking} />
                      <ShareButton
                        url={note.url}
                        title={note.name}
                        tracking={tracking}
                      />
                    </>
                  ) : (
                    <>
                      <Button type="button" size="sm" className="h-9 gap-1.5 sm:h-8">
                        <Eye className="size-3.5" aria-hidden="true" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 gap-1.5 sm:h-8"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        Download
                      </Button>
                    </>
                  )}
                </div>
              }
            />
            );
          })}
        </ResourceGrid>
      )}

      {!isLoading && filtered.length > 0 ? (
        <AdSlot placement="listing" className="mt-10" />
      ) : null}
    </>
  );
}
