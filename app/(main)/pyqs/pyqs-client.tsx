"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { FileSearch, ScrollText, Eye } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { requestHrefForPreference } from "@/lib/academicOptions";
import { trackUsageEvent } from "@/lib/usageClient";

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

interface PYQData {
  id: string;
  semester: string;
  year: string;
  branch: string;
  fileSize: string;
  url: string;
  createdAt: Date | string;
  contributor: PublicUserProfile | null;
}

export function SearchPYQClient({
  initialData,
  isLoading,
}: {
  initialData: PYQData[];
  isLoading?: boolean;
}) {
  const [query, setQuery] = useState("");

  const filtered = initialData.filter((el) =>
    `${toOrdinalWord(Number(el.semester))} ${el.semester} ${el.branch} ${formatFileSize(el.fileSize)} ${el.year}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <>
      <div className="frame-line-bottom mb-8 pb-6">
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by year, semester, branch…"
          aria-label="Search past questions by year, semester or branch"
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
          title="No past questions found"
          description={
            query
              ? `Nothing matches “${query}”. Try a different year, semester or branch.`
              : "Past question papers will appear here once they are uploaded."
          }
          actionLabel="Request past questions"
          actionHref={requestHrefForPreference({ type: "PYQ" })}
        />
      ) : (
        <ResourceGrid>
          {filtered.map((el) => {
            const tracking = {
              resourceType: "PYQ" as const,
              resourceId: el.id,
            };
            return (
            <ResourceCard
              key={el.id}
              icon={ScrollText}
              title={`Semester ${el.semester}`}
              subtitle={el.branch}
              meta={
                <>
                  {formatFileSize(el.fileSize)} &middot;{" "}
                  {formatResourceDate(el.createdAt)}
                </>
              }
              contributor={el.contributor}
              topRight={
                <>
                  <FavoriteButton itemId={el.id} type="PYQ" />
                  <Badge variant="secondary" className="font-semibold">
                    {el.year}
                  </Badge>
                </>
              }
              actions={
                <>
                  <PDFViewerDialog
                    url={el.url}
                    title={`Semester ${el.semester} · ${el.year}`}
                    tracking={tracking}
                  />
                  <Button variant="outline" size="sm" className="h-9 sm:h-8" asChild>
                    <a
                      href={getDownloadUrl(el.url)}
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
                  <CopyLinkButton url={el.url} tracking={tracking} />
                  <ShareButton
                    url={el.url}
                    title={`Semester ${el.semester} ${el.year}`}
                    tracking={tracking}
                  />
                </>
              }
            />
            );
          })}
        </ResourceGrid>
      )}
    </>
  );
}
