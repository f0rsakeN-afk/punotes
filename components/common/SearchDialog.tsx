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

  // Focus input when dialog opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery("");
      setResults([]);
      setSelectedIndex(0);
    }
  }, [open]);

  // Search when query changes (public endpoint — works signed out)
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
        <DialogContent className="gap-0 overflow-hidden bg-popover p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">Search notes, syllabus and past questions</DialogDescription>
          {/* Search input */}
          <div className="flex items-center gap-3 border-b border-border/70 px-4">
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
              className="h-12 flex-1 border-0 bg-transparent px-2 text-base shadow-none placeholder:text-muted-foreground focus-visible:ring-0 dark:text-foreground"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="shrink-0 rounded-md p-0.5 text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Results */}
          <div role="listbox" aria-label="Search results" className="max-h-80 overflow-y-auto p-2">
            {query.length < 2 ? (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                Type at least 2 characters to search
              </div>
            ) : loading && results.length === 0 ? (
              <div className="space-y-1" aria-hidden="true">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2.5">
                    <div className="size-8 shrink-0 animate-pulse rounded-lg bg-muted" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : results.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                No results found for “{query}”
              </div>
            ) : (
              <div className="space-y-1">
                {results.map((result, i) => {
                  const Icon = typeIcon[result.type];
                  return (
                    <button
                      key={result.id}
                      id={`search-option-${i}`}
                      role="option"
                      aria-selected={i === selectedIndex}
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
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                        i === selectedIndex ? "bg-primary/10 dark:bg-primary/15" : "hover:bg-muted/60"
                      )}
                    >
                      <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-4" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={cn(
                          "truncate text-sm font-medium",
                          i === selectedIndex && "text-foreground"
                        )}>{result.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {result.branch} &middot; Sem {result.semester}
                          {result.subject && ` · ${result.subject}`}
                        </p>
                      </div>
                      <span className="shrink-0 rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary">
                        {typeLabel[result.type]}
                      </span>
                      <ArrowRight className={cn(
                        "size-3.5 shrink-0 transition-colors",
                        i === selectedIndex ? "text-primary" : "text-muted-foreground"
                      )} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer hint */}
          <div className="flex items-center gap-4 border-t border-border/70 px-4 py-2.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-[10px]">↑↓</kbd>
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-[10px]">↵</kbd>
              Open
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>
              Close
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
