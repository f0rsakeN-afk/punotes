"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Cpu, Building2, Network, Zap, Layers, Laptop, Database, ArrowRight } from "lucide-react";
import { FilterChip } from "@/components/shared/FilterChip";
import { SearchInput } from "@/components/shared/SearchInput";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";

const branches = [
  "Computer Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Electronics and Communication",
  "BCA",
  "BIT",
] as const;

type Branch = (typeof branches)[number];
type Category = "All" | "Engineering" | "IT";

const category: Record<Branch, Exclude<Category, "All">> = {
  "Computer Engineering": "Engineering",
  "Civil Engineering": "Engineering",
  "Electrical Engineering": "Engineering",
  "Electronics and Communication": "Engineering",
  BCA: "IT",
  BIT: "IT",
};

const description: Record<Branch, string> = {
  "Computer Engineering": "Systems, architecture, AI, and software engineering.",
  "Civil Engineering": "Infrastructure, bridges, and structural design.",
  "Electrical Engineering": "Power systems, circuits, and energy.",
  "Electronics and Communication": "Telecom, embedded systems, and IoT.",
  BCA: "Programming, apps, and real-world development.",
  BIT: "IT systems, networking, and enterprise solutions.",
};

const icon: Record<Branch, React.ElementType> = {
  "Computer Engineering": Cpu,
  "Civil Engineering": Building2,
  "Electrical Engineering": Zap,
  "Electronics and Communication": Network,
  BCA: Laptop,
  BIT: Database,
};

const filters: { label: Category; icon: React.ReactNode }[] = [
  { label: "All", icon: <Layers className="size-3.5" aria-hidden="true" /> },
  { label: "Engineering", icon: <Zap className="size-3.5" aria-hidden="true" /> },
  { label: "IT", icon: <Laptop className="size-3.5" aria-hidden="true" /> },
];

export default function BranchesPage() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Category>("All");

  const filtered = useMemo(
    () =>
      branches.filter(
        (b) =>
          (active === "All" || category[b] === active) &&
          b.toLowerCase().includes(query.toLowerCase())
      ),
    [query, active]
  );

  return (
    <>
      <PageHeader
        title="Explore Branches"
        description="Choose your department to access notes, syllabus, and past questions."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/subjects">
              <Layers className="mr-1.5 size-3.5" aria-hidden="true" />
              Browse by subject
            </Link>
          </Button>
        }
        className="mb-8"
      />

      <div className="frame-line-bottom mb-8 flex flex-col gap-3 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {filters.map((f) => (
            <FilterChip
              key={f.label}
              active={active === f.label}
              onClick={() => setActive(f.label)}
            >
              {f.icon}
              {f.label}
            </FilterChip>
          ))}
        </div>

        <SearchInput
          placeholder="Search branches…"
          aria-label="Search branches"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="sm:max-w-56"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No branches found"
          description={`No departments match “${query}”. Try a different search.`}
          actionLabel="Clear search"
          onAction={() => setQuery("")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => {
            const Icon = icon[b];
            return (
              <Link
                key={b}
                href={`/pdfs/${encodeURIComponent(b)}`}
                prefetch
                className="group flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-xs transition-[border-color,box-shadow] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <div className="flex items-start justify-between">
                  <div
                    aria-hidden="true"
                    className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground"
                  >
                    <Icon className="size-4" strokeWidth={1.75} />
                  </div>
                  <Badge variant="secondary" className="text-xs font-medium">
                    {category[b]}
                  </Badge>
                </div>

                <div className="space-y-1">
                  <h3 className="font-heading text-[0.95rem] font-semibold tracking-tight text-foreground transition-colors duration-150 group-hover:text-primary">
                    {b}
                  </h3>
                  <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {description[b]}
                  </p>
                </div>

                <div className="mt-auto flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">
                  Select semester
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
