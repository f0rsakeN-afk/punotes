"use client";

import { useDeferredValue, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, Eye, FileSearch, FileText, Filter, X } from "lucide-react";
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
import { trackUsageEvent } from "@/lib/usageClient";
import { resourceElementId, useFocusTarget } from "@/hooks/useFocusTarget";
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

const subjectOf = (note: NotesData) => note.subject?.trim() ?? "";
const subjectKeyOf = (note: NotesData) =>
  subjectOf(note).toLowerCase().replace(/\s+/g, " ");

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

  const [query, setQuery] = useState("");
  // Keep typing responsive while filtering a long semester list in the
  // background; the input value itself updates immediately.
  const deferredQuery = useDeferredValue(query);
  const [activeSubject, setActiveSubject] = useState<string | null>(null);
  const [authGateOpen, setAuthGateOpen] = useState(false);
  const { user, isLoading: authLoading } = useAuth();
  const focusHighlightId = useFocusTarget();

  // Merge case and whitespace variants ("ai" and "AI") into one filter chip.
  // Keep the variant used most often as its label.
  const { subjects, subjectLabels } = useMemo(() => {
    const groups = new Map<string, Map<string, number>>();
    for (const note of initialData) {
      const raw = subjectOf(note);
      if (!raw) continue;
      const key = raw.toLowerCase().replace(/\s+/g, " ");
      const variants = groups.get(key) ?? new Map<string, number>();
      variants.set(raw, (variants.get(raw) ?? 0) + 1);
      groups.set(key, variants);
    }
    const labels = new Map<string, string>();
    const list: { key: string; label: string }[] = [];
    for (const [key, variants] of groups) {
      const [label] = Array.from(variants.entries()).sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
      )[0];
      labels.set(key, label);
      list.push({ key, label });
    }
    list.sort((a, b) => a.label.localeCompare(b.label));
    return { subjects: list, subjectLabels: labels };
  }, [initialData]);

  const filtered = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase();
    return initialData.filter((n) => {
      const key = subjectKeyOf(n);
      const subject = subjectLabels.get(key) ?? subjectOf(n);
      const matchesQuery =
        !normalizedQuery ||
        `${n.name} ${subject}`.toLowerCase().includes(normalizedQuery);
      const matchesSubject = !activeSubject || key === activeSubject;
      return matchesQuery && matchesSubject;
    });
  }, [initialData, deferredQuery, activeSubject, subjectLabels]);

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

  const handleGatedAction = (e: React.MouseEvent) => {
    if (!user && !authLoading) {
      e.preventDefault();
      e.stopPropagation();
      setAuthGateOpen(true);
    }
  };

  return (
    <>
      <AuthGateDialog
        open={authGateOpen}
        onOpenChange={setAuthGateOpen}
        resourceLabel="notes"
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

        {subjects.length > 0 && (
          <div className="scrollbar-hide -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <FilterChip active={!activeSubject} onClick={() => setActiveSubject(null)}>
              <Filter className="size-3" aria-hidden="true" />
              All
            </FilterChip>
            {subjects.map((subject) => (
              <FilterChip
                key={subject.key}
                active={activeSubject === subject.key}
                onClick={() =>
                  setActiveSubject(
                    activeSubject === subject.key ? null : subject.key
                  )
                }
              >
                {subject.label}
              </FilterChip>
            ))}
          </div>
        )}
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
          {filtered.map((note) => {
            const tracking = {
              resourceType: "NOTES" as const,
              resourceId: note.id,
            };
            return (
            <ResourceCard
              key={note.id}
              id={resourceElementId(note.id)}
              highlighted={focusHighlightId === note.id}
              icon={FileText}
              title={note.name}
              subtitle={
                subjectLabels.get(subjectKeyOf(note)) ||
                subjectOf(note) ||
                undefined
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
