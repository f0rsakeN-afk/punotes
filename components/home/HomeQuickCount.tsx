"use client";

import { useQuery } from "@tanstack/react-query";

interface AboutStats {
  userCount: number;
  notesCount: number;
  syllabusCount: number;
  pyqCount: number;
}

async function fetchAboutStats(): Promise<AboutStats> {
  const res = await fetch("/api/stats/about");
  if (!res.ok) throw new Error("Failed to load stats");
  return res.json();
}

export function useHomeStats() {
  return useQuery({
    queryKey: ["home-stats"],
    queryFn: fetchAboutStats,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function HomeQuickCount({
  field,
  fallback,
  suffix,
}: {
  field: "notesCount" | "syllabusCount" | "pyqCount";
  fallback: string;
  suffix: string;
}) {
  const { data } = useHomeStats();
  const value = data?.[field];
  return <>{value ? `${value}${suffix}` : fallback}</>;
}
