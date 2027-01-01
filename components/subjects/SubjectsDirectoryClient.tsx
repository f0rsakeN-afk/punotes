"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers, SearchX } from "lucide-react";

import { AdSlot } from "@/components/ads/AdSlot";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { FilterChip } from "@/components/shared/FilterChip";
import { SearchInput } from "@/components/shared/SearchInput";
import {
  compareSemesterLabels,
  semesterSubjectsHref,
  subjectHref,
  type SubjectDirectory,
} from "@/lib/subjects";

export function SubjectsDirectoryClient({
  directory,
}: {
  directory: SubjectDirectory;
}) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [activeBranch, setActiveBranch] = useState<string>("all");

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const branchOptions = useMemo(
    () => directory.branches.map((branch) => branch.branch),
    [directory.branches]
  );

  const visibleBranches = useMemo(
    () =>
      directory.branches
        .filter(
          (branch) => activeBranch === "all" || branch.branch === activeBranch
        )
        .map((branch) => {
          const semesters = branch.semesters
            .filter((semester) => {
              if (!normalizedQuery) return true;
              if (branch.branch.toLowerCase().includes(normalizedQuery)) {
                return true;
              }
              return (
                `semester ${semester.semester} s${semester.semester}`
                  .toLowerCase()
                  .includes(normalizedQuery) ||
                semester.subjects.some((subject) =>
                  `${subject.label} ${subject.slug}`
                    .toLowerCase()
                    .includes(normalizedQuery)
                )
              );
            })
            .map((semester) => ({
              ...semester,
              subjects: semester.subjects.filter((subject) => {
                if (!normalizedQuery) return true;
                return (
                  branch.branch.toLowerCase().includes(normalizedQuery) ||
                  `semester ${semester.semester} s${semester.semester}`
                    .toLowerCase()
                    .includes(normalizedQuery) ||
                  `${subject.label} ${subject.slug}`
                    .toLowerCase()
                    .includes(normalizedQuery)
                );
              }),
            }))
            .filter((semester) => semester.subjects.length > 0)
            .sort((a, b) => compareSemesterLabels(a.semester, b.semester));

          return { ...branch, semesters };
        })
        .filter((branch) => branch.semesters.length > 0),
    [directory.branches, activeBranch, normalizedQuery]
  );

  const hasResults = visibleBranches.length > 0;

  return (
    <>
      <div className="frame-line-bottom mb-8 flex flex-col gap-3 pb-6">
        <SearchInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search subjects, branches, or semesters…"
          aria-label="Search subjects by name, branch, or semester"
        />
        {branchOptions.length > 1 ? (
          <div className="scrollbar-hide -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <FilterChip
              active={activeBranch === "all"}
              onClick={() => setActiveBranch("all")}
            >
              <Layers className="size-3" aria-hidden="true" />
              All branches
            </FilterChip>
            {branchOptions.map((branch) => (
              <FilterChip
                key={branch}
                active={activeBranch === branch}
                onClick={() =>
                  setActiveBranch(activeBranch === branch ? "all" : branch)
                }
              >
                {branch}
              </FilterChip>
            ))}
          </div>
        ) : null}
      </div>

      {hasResults ? (
        <>
          <div className="space-y-10">
            {visibleBranches.map((branch) => {
              const visibleSubjects = branch.semesters.reduce(
                (sum, semester) => sum + semester.subjects.length,
                0
              );
              const visibleNotes = branch.semesters.reduce(
                (sum, semester) =>
                  sum +
                  semester.subjects.reduce(
                    (subjectSum, subject) => subjectSum + subject.count,
                    0
                  ),
                0
              );

              const branchHeadingId = `branch-${branch.branch
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")}`;
              return (
                <section
                  key={branch.branch}
                  aria-labelledby={branchHeadingId}
                >
                  <div className="frame-line-bottom mb-5 flex flex-col gap-3 pb-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                      <h2
                        id={branchHeadingId}
                        className="font-heading text-xl font-semibold tracking-[-0.02em] text-foreground"
                      >
                        {branch.branch}
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {visibleSubjects} subject
                        {visibleSubjects === 1 ? "" : "s"} &middot;{" "}
                        {visibleNotes} note{visibleNotes === 1 ? "" : "s"}
                      </p>
                    </div>
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="w-fit"
                    >
                      <Link
                        href={`/pdfs/${encodeURIComponent(branch.branch)}`}
                      >
                        Browse notes
                        <ArrowRight className="ml-1.5 size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {branch.semesters.map((semester) => (
                      <div
                        key={semester.semester}
                        className="rounded-xl border border-border bg-card p-5 shadow-xs"
                      >
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <h3 className="font-heading text-base font-semibold tracking-tight text-foreground">
                            Semester {semester.semester}
                          </h3>
                          <Link
                            href={semesterSubjectsHref(
                              branch.branch,
                              semester.semester
                            )}
                            className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary transition-colors outline-none hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-ring/40"
                          >
                            View semester
                            <ArrowRight className="size-3" aria-hidden="true" />
                          </Link>
                        </div>
                        <ul className="flex flex-wrap gap-1.5">
                          {semester.subjects.map((subject) => (
                            <li key={subject.slug}>
                              <Link
                                href={subjectHref(
                                  branch.branch,
                                  semester.semester,
                                  subject.slug
                                )}
                                className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-[border-color,background-color,color] duration-150 outline-none hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                              >
                                {subject.label}
                                <span className="text-[11px] font-normal text-muted-foreground tabular-nums">
                                  {subject.count}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
          <AdSlot placement="listing" className="mt-10" />
        </>
      ) : (
        <EmptyState
          icon={<SearchX className="size-6" aria-hidden="true" />}
          title="No subjects found"
          description={
            normalizedQuery
              ? `No subjects match “${query.trim()}”. Try a different subject, branch, or semester.`
              : "No subjects are available for this branch yet."
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {normalizedQuery ? (
                <Button type="button" size="sm" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              ) : null}
              {activeBranch !== "all" ? (
                <Button
                  type="button"
                  size="sm"
                  variant={normalizedQuery ? "outline" : "default"}
                  onClick={() => setActiveBranch("all")}
                >
                  Show all branches
                </Button>
              ) : null}
            </div>
          }
        />
      )}
    </>
  );
}
