"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { FileSearch, BookOpen, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getDownloadUrl } from "@/utils/googleDrive";
import { toOrdinalWord } from "@/utils/toOrdinalWord";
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
import { SearchInput } from "@/components/shared/SearchInput";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatFileSize, formatResourceDate } from "@/lib/resourceMeta";
import type { PublicUserProfile } from "@/lib/userProfile";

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
        <Eye data-icon="inline-start" className="size-3.5" />
        View
      </Button>
    ),
  }
);

interface SyllabusData {
  id: string;
  semester: string;
  branch: string;
  fileSize: string;
  url: string;
  createdAt: Date | string;
  contributor: PublicUserProfile | null;
}

export function SearchSyllabusClient({
  initialData,
  isLoading,
}: {
  initialData: SyllabusData[];
  isLoading?: boolean;
}) {
  const [query, setQuery] = useState("");

  const filtered = initialData.filter((el) =>
    `${toOrdinalWord(Number(el.semester))} ${el.semester} ${el.branch} ${formatFileSize(el.fileSize)}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <>
      <div className="frame-line-bottom mb-8 pb-6">
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by semester or branch…"
          aria-label="Search syllabus by semester or branch"
        />
      </div>

      {isLoading ? (
        <ResourceGrid>
          {Array.from({ length: 6 }).map((_, i) => (
            <ResourceSkeleton key={i} withFavorite />
          ))}
        </ResourceGrid>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="size-6" aria-hidden="true" />}
          title="No syllabus found"
          description={
            query
              ? `Nothing matches “${query}”. Try a different semester or branch.`
              : "Syllabus files will appear here once they are uploaded."
          }
        />
      ) : (
        <ResourceGrid>
          {filtered.map((el) => (
            <ResourceCard
              key={el.id}
              icon={BookOpen}
              title={`Semester ${el.semester}`}
              subtitle={el.branch}
              meta={
                <>
                  {formatFileSize(el.fileSize)} &middot;{" "}
                  {formatResourceDate(el.createdAt)}
                </>
              }
              contributor={el.contributor}
              topRight={<FavoriteButton itemId={el.id} type="SYLLABUS" />}
              actions={
                <>
                  <PDFViewerDialog
                    url={el.url}
                    title={`Semester ${el.semester} · ${el.branch}`}
                  />
                  <Button variant="outline" size="sm" className="h-9 sm:h-8" asChild>
                    <a
                      href={getDownloadUrl(el.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                    >
                      Download
                    </a>
                  </Button>
                  <CopyLinkButton url={el.url} />
                  <ShareButton
                    url={el.url}
                    title={`Semester ${el.semester} · ${el.branch}`}
                  />
                </>
              }
            />
          ))}
        </ResourceGrid>
      )}
    </>
  );
}
