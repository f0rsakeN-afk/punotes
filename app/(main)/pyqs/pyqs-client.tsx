"use client";

import { Suspense, useCallback, useDeferredValue, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { FileSearch, ScrollText, Eye } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdSlot } from "@/components/ads/AdSlot";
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
import { resourceElementId } from "@/hooks/useFocusTarget";
import { FocusTargetSync } from "@/components/shared/FocusTargetSync";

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
  const deferredQuery = useDeferredValue(query);
  const [focusHighlightId, setFocusHighlightId] = useState<string | null>(null);

  const searchIndex = useMemo(
    () =>
      initialData.map((el) => ({
        el,
        searchText:
          `${toOrdinalWord(Number(el.semester))} ${el.semester} ${el.branch} ${formatFileSize(el.fileSize)} ${el.year}`.toLowerCase(),
        tracking: {
          resourceType: "PYQ" as const,
          resourceId: el.id,
        },
      })),
    [initialData]
  );

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      normalizedQuery
        ? searchIndex.filter((item) =>
            item.searchText.includes(normalizedQuery)
          )
        : searchIndex,
    [searchIndex, normalizedQuery]
  );

  const handleQueryChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setQuery(event.target.value);
    },
    []
  );
  const clearQuery = useCallback(() => setQuery(""), []);

  return (
    <>
      <Suspense fallback={null}>
        <FocusTargetSync onFocus={setFocusHighlightId} />
      </Suspense>
      <div className="frame-line-bottom mb-8 pb-6">
        <SearchInput
          value={query}
          onChange={handleQueryChange}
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
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {query ? (
                <Button type="button" size="sm" onClick={clearQuery}>
                  Clear search
                </Button>
              ) : null}
              <Button
                asChild
                size="sm"
                variant={query ? "outline" : "default"}
              >
                <Link href={requestHrefForPreference({ type: "PYQ" })}>
                  Request past questions
                </Link>
              </Button>
            </div>
          }
        />
      ) : (
        <ResourceGrid>
          {filtered.map(({ el, tracking }) => {
            return (
            <ResourceCard
              key={el.id}
              id={resourceElementId(el.id)}
              highlighted={focusHighlightId === el.id}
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

      {!isLoading && filtered.length > 0 ? (
        <AdSlot placement="listing" className="mt-10" />
      ) : null}
    </>
  );
}
