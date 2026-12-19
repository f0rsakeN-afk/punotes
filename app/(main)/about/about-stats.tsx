"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpen, FileText, GraduationCap, Users } from "lucide-react";

function StatSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-3 size-4 rounded bg-muted" />
      <div className="mb-1.5 h-8 w-16 rounded bg-muted" />
      <div className="h-4 w-24 rounded bg-muted" />
    </div>
  );
}

export function AboutStats() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["stats"],
    queryFn: async () => {
      const res = await fetch("/api/stats/about");
      if (!res.ok) throw new Error("Failed to load stats");
      return res.json();
    },
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
  });

  const statItems = [
    {
      label: "Active Students",
      value: stats?.userCount.toLocaleString() ?? "...",
      icon: Users,
    },
    {
      label: "Notes Available",
      value: stats?.notesCount.toLocaleString() ?? "...",
      icon: FileText,
    },
    {
      label: "Syllabus Files",
      value: stats?.syllabusCount.toLocaleString() ?? "...",
      icon: BookOpen,
    },
    {
      label: "Past Questions",
      value: stats?.pyqCount.toLocaleString() ?? "...",
      icon: GraduationCap,
    },
  ];

  return (
    <section className="frame-line-bottom py-10">
      <div
        className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4"
        role="status"
        aria-live="polite"
      >
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)
          : statItems.map((stat) => (
              <div key={stat.label}>
                <stat.icon
                  className="mb-3 size-4 text-primary"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="font-heading text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            ))}
      </div>
    </section>
  );
}
