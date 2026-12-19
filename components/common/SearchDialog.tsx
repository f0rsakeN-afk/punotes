"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Search, FileText, BookOpen, ScrollText, Loader2, X, ArrowRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface SearchResult {
  type: "NOTES" | "SYLLABUS" | "PYQ";
  id: string;
  title: string;
  branch: string;
  semester: string;
  url: string;
  createdAt: string;
  subject?: string;
}

const typeIcon = {
  NOTES: FileText,
  SYLLABUS: BookOpen,
  PYQ: ScrollText,
};

const typeLabel = {
  NOTES: "Note",
  SYLLABUS: "Syllabus",
  PYQ: "PYQ",
};

export function SearchDialog({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Listen for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, []);

  // Reset state whenever the dialog opens
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery("");
      setResults([]);
      setSelectedIndex(0);
    }
  }, [open]);

  // Search when query changes (public endpoint - works signed out)
  useEffect(() => {
    if (!query || query.length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults([]);
      return;
    }

    const controller = new AbortController();
    const debounce = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const data = await res.json();
        setResults(data.results || []);
        setSelectedIndex(0);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(debounce);
      controller.abort();
    };
  }, [query]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => {
          const next = Math.min(i + 1, results.length - 1);
          document.getElementById(`search-option-${next}`)?.scrollIntoView({ block: "nearest" });
          return next;
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => {
          const next = Math.max(i - 1, 0);
          document.getElementById(`search-option-${next}`)?.scrollIntoView({ block: "nearest" });
          return next;
        });
      } else if (e.key === "Enter" && results[selectedIndex]) {
        e.preventDefault();
        const result = results[selectedIndex];
        if (result.type === "NOTES") {
          router.push(`/pdfs/${encodeURIComponent(result.branch)}/${result.semester}`);
        } else if (result.type === "SYLLABUS") {
          router.push("/syllabus");
        } else {
          router.push("/pyqs");
        }
        setOpen(false);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    },
    [results, selectedIndex, router]
  );

  return (
    <>
      <div onClick={() => setOpen(true)}>{children}</div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          disableAnimation
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
          className="top-[10vh] flex h-[min(72dvh,29rem)] w-[calc(100%-1.5rem)] translate-y-0 flex-col gap-0 overflow-hidden rounded-xl border border-border bg-popover p-0 shadow-lg sm:top-[12vh] sm:max-w-xl"
        >
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">
            Search notes, syllabus and past questions
          </DialogDescription>

          {/* Search input */}
          <div className="flex shrink-0 items-center gap-2.5 border-b border-line px-4">
            {loading ? (
              <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
            ) : (
              <Search className="size-4 shrink-0 text-muted-foreground" />
            )}
            <Input
              ref={inputRef}
              value={query}
              aria-label="Search notes, syllabus and past questions"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search notes, syllabus, PYQs..."
              autoComplete="off"
              spellCheck={false}
              className="h-13 flex-1 border-0 bg-transparent px-0 text-base shadow-none placeholder:text-muted-foreground focus-visible:border-transparent focus-visible:ring-0 md:text-base"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <X className="size-4" />
              </button>
            ) : (
              <kbd className="hidden h-5 shrink-0 items-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] leading-none text-muted-foreground sm:inline-flex">
                Esc
              </kbd>
            )}
          </div>

          {/* Results */}
          <div
            role="listbox"
            aria-label="Search results"
            className="min-h-0 flex-1 overflow-y-auto p-2"
          >
            {query.length < 2 ? (
              <div className="flex h-full flex-col items-center justify-center gap-1.5 px-6 text-center">
                <p className="text-sm font-medium text-foreground">Search PuNotes</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Type at least 2 characters to find notes, syllabus and past questions.
                </p>
              </div>
            ) : loading && results.length === 0 ? (
              <div className="space-y-1" aria-hidden="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2.5">
                    <div className="size-9 shrink-0 animate-pulse rounded-lg bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : results.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-1.5 px-6 text-center">
                <p className="text-sm font-medium text-foreground">No results found</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Nothing matches &ldquo;{query}&rdquo;. Try a subject, branch or semester.
                </p>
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
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setSelectedIndex(i)}
                      onClick={() => {
                        if (result.type === "NOTES") {
                          router.push(`/pdfs/${encodeURIComponent(result.branch)}/${result.semester}`);
                        } else if (result.type === "SYLLABUS") {
                          router.push("/syllabus");
                        } else {
                          router.push("/pyqs");
                        }
                        setOpen(false);
                      }}
                      className={cn(
                        "flex min-h-14 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40",
                        selected ? "bg-muted" : "hover:bg-muted/60"
                      )}
                    >
                      <div
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-lg transition-colors",
                          selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-primary/10 text-primary"
                        )}
                      >
                        <Icon className="size-4" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {result.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {result.branch} · Sem {result.semester}
                          {result.subject ? ` · ${result.subject}` : null}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {typeLabel[result.type]}
                      </span>
                      <ArrowRight
                        className={cn(
                          "size-3.5 shrink-0 transition-colors",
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
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] leading-none">
                  &uarr;&darr;
                </kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] leading-none">
                  &crarr;
                </kbd>
                Open
              </span>
              <span className="hidden items-center gap-1.5 sm:flex">
                <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] leading-none">
                  Esc
                </kbd>
                Close
              </span>
            </div>
            <span className="shrink-0 tabular-nums">
              {query.length >= 2
                ? `${results.length} result${results.length === 1 ? "" : "s"}`
                : "PuNotes search"}
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
