"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, Eye, FileSearch, FileText, Filter, X } from "lucide-react";
import { useAuthUser } from "@/components/shared/AuthProvider";

import { Button } from "@/components/ui/button";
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
  { loading: () => <Button size="sm" disabled>Loading…</Button> }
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
  createdAt: Date;
  semester: string;
  branch: string;
}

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
  const [activeSubject, setActiveSubject] = useState<string | null>(null);
  const [authGateOpen, setAuthGateOpen] = useState(false);
  const user = useAuthUser();

  const subjects = useMemo(
    () => Array.from(new Set(initialData.map((n) => n.subject))).sort(),
    [initialData]
  );

  const filtered = useMemo(() => {
    return initialData.filter((n) => {
      const matchesQuery =
        !query || `${n.name} ${n.subject}`.toLowerCase().includes(query.toLowerCase());
      const matchesSubject = !activeSubject || n.subject === activeSubject;
      return matchesQuery && matchesSubject;
    });
  }, [initialData, query, activeSubject]);

  const handleGatedAction = (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault();
      e.stopPropagation();
      setAuthGateOpen(true);
    }
  };

  return (
    <>
      <AuthGateDialog open={authGateOpen} onOpenChange={setAuthGateOpen} />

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
              <Filter className="size-3" />
              All
            </FilterChip>
            {subjects.map((subject) => (
              <FilterChip
                key={subject}
                active={activeSubject === subject}
                onClick={() =>
                  setActiveSubject(activeSubject === subject ? null : subject)
                }
              >
                {subject}
              </FilterChip>
            ))}
          </div>
        )}
      </div>

      {activeSubject && (
        <div className="mb-6 flex flex-wrap items-center gap-2" role="status" aria-live="polite">
          <span className="text-xs text-muted-foreground">Filtered by:</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 py-0.5 pr-1 pl-2 text-xs font-medium text-primary">
            {activeSubject}
            <button
              type="button"
              onClick={() => setActiveSubject(null)}
              aria-label="Clear subject filter"
              className="grid size-4 place-items-center rounded-full transition-colors outline-none hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring/40"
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
        />
      ) : (
        <ResourceGrid>
          {filtered.map((note) => (
            <ResourceCard
              key={note.id}
              icon={FileText}
              title={note.name}
              subtitle={note.subject}
              meta={
                <>
                  {formatFileSize(note.fileSize)} &middot;{" "}
                  {formatResourceDate(note.createdAt)}
                </>
              }
              topRight={<FavoriteButton itemId={note.id} type="NOTES" />}
              actions={
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  onClick={handleGatedAction}
                  role="group"
                  aria-label="View or download note (requires sign-in if gated)"
                >
                  {user ? (
                    <>
                      <PDFViewerDialog url={note.url} title={note.name} />
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={getDownloadUrl(note.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                        >
                          Download
                        </a>
                      </Button>
                      <CopyLinkButton url={note.url} />
                      <ShareButton url={note.url} title={note.name} />
                    </>
                  ) : (
                    <>
                      <Button size="sm" className="gap-1.5">
                        <Eye className="size-3.5" />
                        View
                      </Button>
                      <Button variant="outline" size="sm" className="gap-1.5">
                        <Download className="size-3.5" />
                        Download
                      </Button>
                    </>
                  )}
                </div>
              }
            />
          ))}
        </ResourceGrid>
      )}
    </>
  );
}
