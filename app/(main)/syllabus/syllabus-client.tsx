"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { FileSearch, FileText } from "lucide-react";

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

const PDFViewerDialog = dynamic(
  () => import("@/components/common/PDFViewerDialog").then((m) => m.PDFViewerDialog),
  { loading: () => <Button size="sm" disabled>Loading…</Button> }
);

interface SyllabusData {
  id: string;
  semester: string;
  branch: string;
  fileSize: string;
  url: string;
  createdAt: Date;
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
    `${toOrdinalWord(Number(el.semester))} ${el.branch} ${el.fileSize}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <>
      <div className="mb-8 border-b border-line pb-6">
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
              icon={FileText}
              title={`${toOrdinalWord(Number(el.semester))} Semester`}
              subtitle={el.branch}
              meta={el.fileSize}
              topRight={<FavoriteButton itemId={el.id} type="SYLLABUS" />}
              actions={
                <>
                  <PDFViewerDialog
                    url={el.url}
                    title={`${toOrdinalWord(Number(el.semester))} Semester · ${el.branch}`}
                  />
                  <Button variant="outline" size="sm" asChild>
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
                    title={`${toOrdinalWord(Number(el.semester))} Semester ${el.branch}`}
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
