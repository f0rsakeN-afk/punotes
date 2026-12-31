"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type RefObject,
} from "react";
import {
  ArrowRightIcon,
  BookOpenIcon,
  FileTextIcon,
  LoaderCircleIcon,
  ScrollTextIcon,
  SearchIcon,
  SearchXIcon,
  XIcon,
} from "@/components/shared/ClientIcons";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { RESOURCE_TYPE_SINGULAR_LABEL } from "@/lib/resourceMeta";
import { requestHrefForPreference } from "@/lib/academicOptions";
import type { PublicUserProfile } from "@/lib/userProfile";
import { ContributorBadge } from "@/components/shared/ContributorBadge";

interface SearchResult {
  type: "NOTES" | "SYLLABUS" | "PYQ";
  id: string;
  title: string;
  branch: string;
  semester: string;
  url: string;
  createdAt: string;
  subject?: string;
  contributor?: PublicUserProfile | null;
}

const typeIcon = {
  NOTES: FileTextIcon,
  SYLLABUS: BookOpenIcon,
  PYQ: ScrollTextIcon,
};

const typeLabel = {
  NOTES: RESOURCE_TYPE_SINGULAR_LABEL.NOTES,
  SYLLABUS: RESOURCE_TYPE_SINGULAR_LABEL.SYLLABUS,
  PYQ: RESOURCE_TYPE_SINGULAR_LABEL.PYQ,
};

const suggestions = ["Computer", "Civil", "BCA"];

const SEARCH_CACHE_TTL = 5 * 60 * 1000;
const SEARCH_CACHE_MAX = 40;

const searchCache = new Map<
  string,
  { results: SearchResult[]; at: number }
>();

function readCachedResults(key: string): SearchResult[] | null {
  const hit = searchCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > SEARCH_CACHE_TTL) {
    searchCache.delete(key);
    return null;
  }
  // Refresh recency so the map behaves like a small LRU cache.
  searchCache.delete(key);
  searchCache.set(key, hit);
  return hit.results;
}

function writeCachedResults(key: string, results: SearchResult[]) {
  if (searchCache.size >= SEARCH_CACHE_MAX) {
    const oldest = searchCache.keys().next().value;
    if (oldest !== undefined) searchCache.delete(oldest);
  }
  searchCache.set(key, { results, at: Date.now() });
}

function getResultHref(result: SearchResult) {
  const focus = `focus=${encodeURIComponent(result.id)}`;
  if (result.type === "NOTES") {
    return `/pdfs/${encodeURIComponent(result.branch)}/${encodeURIComponent(result.semester)}?${focus}`;
  }
  if (result.type === "SYLLABUS") return `/syllabus?${focus}`;
  return `/pyqs?${focus}`;
}

export function SearchDialogPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        disableAnimation
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          inputRef.current?.focus();
        }}
        className="top-[10vh] flex h-[min(72dvh,30rem)] w-[calc(100%-1.5rem)] translate-y-0 flex-col gap-0 overflow-hidden rounded-xl border border-border bg-popover p-0 shadow-xl sm:top-[12vh] sm:max-w-xl"
      >
        <SearchDialogBody inputRef={inputRef} onOpenChange={onOpenChange} />
      </DialogContent>
    </Dialog>
  );
}

/**
 * Dialog content unmounts when closed, so search state resets naturally on
 * every open without an effect that clears state after a stale render.
 */
function SearchDialogBody({
  inputRef,
  onOpenChange,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [resultsQuery, setResultsQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();

  // Search when query changes (public endpoint - works signed out).
  useEffect(() => {
    if (query.length < 2) return;

    const cacheKey = query.trim().toLowerCase();
    const cached = readCachedResults(cacheKey);
    if (cached) {
      const applyTimer = setTimeout(() => {
        setResults(cached);
        setResultsQuery(query);
        setError(null);
        setSelectedIndex(0);
        setLoading(false);
      }, 0);
      return () => clearTimeout(applyTimer);
    }

    const controller = new AbortController();
    const debounce = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Search request failed");
        const data = await res.json();
        const nextResults: SearchResult[] = data.results || [];
        if (cacheKey) writeCachedResults(cacheKey, nextResults);
        setResults(nextResults);
        setResultsQuery(query);
        setError(null);
        setSelectedIndex(0);
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setResults([]);
          setResultsQuery(query);
          setError("Search is unavailable right now. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(debounce);
      controller.abort();
    };
  }, [query, retryKey]);

  // Keep the active option in view while navigating with the keyboard.
  useEffect(() => {
    document
      .getElementById(`search-option-${selectedIndex}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const openResult = useCallback(
    (result: SearchResult) => {
      router.push(getResultHref(result));
      onOpenChange(false);
    },
    [router, onOpenChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (results.length === 0) return;
        e.preventDefault();
        const direction = e.key === "ArrowDown" ? 1 : -1;
        setSelectedIndex((i) =>
          Math.min(Math.max(i + direction, 0), results.length - 1)
        );
      } else if (e.key === "Home" || e.key === "End") {
        if (results.length === 0) return;
        e.preventDefault();
        setSelectedIndex(e.key === "Home" ? 0 : results.length - 1);
      } else if (e.key === "Enter") {
        if (loading || resultsQuery !== query) return;
        const result = results[selectedIndex];
        if (!result) return;
        e.preventDefault();
        openResult(result);
      } else if (e.key === "Escape") {
        onOpenChange(false);
      }
    },
    [
      results,
      selectedIndex,
      loading,
      resultsQuery,
      query,
      openResult,
      onOpenChange,
    ]
  );

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setError(null);
    if (value.length < 2) {
      setResults([]);
      setResultsQuery("");
      setLoading(false);
      setSelectedIndex(0);
    }
  };

  const applySuggestion = (value: string) => {
    setQuery(value);
    setError(null);
    inputRef.current?.focus();
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setResultsQuery("");
    setError(null);
    setLoading(false);
    setSelectedIndex(0);
    inputRef.current?.focus();
  };

  const retrySearch = () => {
    if (query.length < 2) return;
    setError(null);
    setLoading(true);
    setRetryKey((key) => key + 1);
  };

  const resultLabel =
    query.length >= 2
      ? `${results.length} result${results.length === 1 ? "" : "s"}`
      : "Notes · Syllabus · Past Questions";

  return (
    <>
      <DialogTitle className="sr-only">Search</DialogTitle>
      <DialogDescription className="sr-only">
        Search notes, syllabus and past questions
      </DialogDescription>

      {/* Search input */}
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-line bg-popover px-4 transition-colors duration-200 focus-within:border-ring/25">
        {loading ? (
          <LoaderCircleIcon className="size-4 shrink-0 animate-spin text-muted-foreground" />
        ) : (
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
        )}
        <input
          ref={inputRef}
          type="text"
          value={query}
          role="combobox"
          aria-label="Search notes, syllabus and past questions"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
          aria-autocomplete="list"
          aria-activedescendant={
            results[selectedIndex]
              ? `search-option-${selectedIndex}`
              : undefined
          }
          onChange={(e) => handleQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search notes, syllabus, past questions..."
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className="h-14 min-w-0 flex-1 appearance-none border-0 bg-transparent px-0 text-base text-foreground caret-primary shadow-none outline-none placeholder:text-muted-foreground"
        />
        {query ? (
          <button
            type="button"
            onClick={clearSearch}
            aria-label="Clear search"
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <XIcon className="size-4" />
          </button>
        ) : (
          <kbd className="hidden h-5 shrink-0 items-center rounded border border-border bg-muted/70 px-1.5 font-mono text-[10px] leading-none text-muted-foreground sm:inline-flex">
            Esc
          </kbd>
        )}
      </div>

      <div className="sr-only" role="status" aria-live="polite">
        {loading
          ? "Searching"
          : error
            ? error
            : query.length >= 2 && results.length === 0
              ? "No results found"
              : results.length > 0
                ? `${results.length} result${results.length === 1 ? "" : "s"} found`
                : ""}
      </div>

      {/* Results */}
      <div
        id="search-results"
        role="listbox"
        aria-label="Search results"
        aria-busy={loading}
        className="min-h-0 flex-1 overflow-y-auto p-2"
      >
        {query.length < 2 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="grid size-10 place-items-center rounded-full border border-border bg-muted/40 text-muted-foreground">
              <SearchIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                Search PuNotes
              </p>
              <p className="mx-auto max-w-[34ch] text-xs leading-relaxed text-muted-foreground">
                Find notes, syllabus, and past questions across every branch and
                semester.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => applySuggestion(suggestion)}
                  className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground outline-none transition-colors duration-150 hover:border-foreground/15 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : loading && results.length === 0 ? (
          <div className="space-y-1" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5"
              >
                <div className="size-9 shrink-0 animate-pulse rounded-lg bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="grid size-10 place-items-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
              <SearchXIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                Couldn&apos;t search right now
              </p>
              <p className="mx-auto max-w-[34ch] text-xs leading-relaxed text-muted-foreground">
                {error}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retrySearch}
            >
              Try again
            </Button>
          </div>
        ) : results.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="grid size-10 place-items-center rounded-full border border-border bg-muted/40 text-muted-foreground">
              <SearchXIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                No results found
              </p>
              <p className="mx-auto max-w-[36ch] text-xs leading-relaxed text-muted-foreground">
                Nothing matches{" "}
                <span className="font-medium text-foreground">
                  &ldquo;{query}&rdquo;
                </span>
                . Try a branch like Computer or BCA.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button asChild variant="outline" size="sm" className="gap-1.5">
                <Link
                  href={requestHrefForPreference({
                    subject: query.trim().slice(0, 100),
                  })}
                  onClick={() => onOpenChange(false)}
                >
                  Request this resource
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearSearch}
                className="gap-1.5"
              >
                <XIcon className="size-3.5" />
                Clear search
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-0.5">
            {results.map((result, i) => {
              const Icon = typeIcon[result.type];
              const selected = i === selectedIndex;
              return (
                <button
                  key={result.id}
                  id={`search-option-${i}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={selected}
                  onMouseMove={() => setSelectedIndex(i)}
                  onMouseEnter={() => router.prefetch(getResultHref(result))}
                  onClick={() => openResult(result)}
                  className={cn(
                    "flex min-h-14 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40",
                    selected
                      ? "bg-muted text-foreground"
                      : "text-foreground hover:bg-muted/60"
                  )}
                >
                  <div
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg transition-colors duration-150",
                      selected
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary/10 text-primary"
                    )}
                  >
                    <Icon className="size-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm leading-snug font-medium text-foreground">
                      {result.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {result.branch} · Semester {result.semester}
                      {result.subject ? ` · ${result.subject}` : null}
                    </p>
                    {result.contributor ? (
                      <ContributorBadge
                        contributor={result.contributor}
                        prefix="By"
                        compact
                        className="mt-0.5 max-w-full"
                      />
                    ) : null}
                  </div>
                  <span className="hidden shrink-0 rounded-md border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground min-[380px]:inline-flex">
                    {typeLabel[result.type]}
                  </span>
                  <ArrowRightIcon
                    className={cn(
                      "hidden size-3.5 shrink-0 transition-colors sm:block",
                      selected ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-[11px] text-muted-foreground">
        <div className="hidden items-center gap-3 sm:flex">
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted/70 px-1.5 font-mono text-[10px] leading-none">
              &uarr;&darr;
            </kbd>
            Navigate
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted/70 px-1.5 font-mono text-[10px] leading-none">
              &crarr;
            </kbd>
            Open
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted/70 px-1.5 font-mono text-[10px] leading-none">
              Esc
            </kbd>
            Close
          </span>
        </div>
        <span className="ml-auto shrink-0 tabular-nums">{resultLabel}</span>
      </div>
    </>
  );
}
