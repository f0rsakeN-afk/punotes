import type { PublicUserProfile } from "@/lib/userProfile";

export interface SearchResult {
  type: "NOTES" | "SYLLABUS" | "PYQ";
  id: string;
  title: string;
  branch: string;
  semester: string;
  url: string;
  createdAt: string;
  subject?: string;
  score: number;
  contributor: PublicUserProfile | null;
}

export interface RawSearchRow {
  type: "NOTES" | "SYLLABUS" | "PYQ";
  id: string;
  name?: string;
  subject?: string | null;
  branch: string;
  semester: string;
  year?: string;
  url: string;
  createdAt: Date;
  score: number;
  total_count: number;
}

/** Escape LIKE/ILIKE wildcards so user input matches literally. */
export function escapeLike(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export function compareSearchResults(
  a: SearchResult,
  b: SearchResult
): number {
  if (b.score !== a.score) return b.score - a.score;
  const timeDiff =
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  if (timeDiff !== 0) return timeDiff;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function mapSearchRows(rows: RawSearchRow[]): SearchResult[] {
  return rows.map((row) => {
    if (row.type === "NOTES") {
      return {
        type: "NOTES" as const,
        id: row.id,
        title: row.name ?? "",
        subject: row.subject ?? undefined,
        branch: row.branch,
        semester: row.semester,
        url: row.url,
        createdAt: new Date(row.createdAt).toISOString(),
        score: Number(row.score) || 0,
        contributor: null,
      };
    }
    if (row.type === "SYLLABUS") {
      return {
        type: "SYLLABUS" as const,
        id: row.id,
        title: `Syllabus - ${row.branch} - Sem ${row.semester}`,
        branch: row.branch,
        semester: row.semester,
        url: row.url,
        createdAt: new Date(row.createdAt).toISOString(),
        score: Number(row.score) || 0,
        contributor: null,
      };
    }
    return {
      type: "PYQ" as const,
      id: row.id,
      title: `PYQ - ${row.branch} - ${row.year ?? ""}`,
      branch: row.branch,
      semester: row.semester,
      url: row.url,
      createdAt: new Date(row.createdAt).toISOString(),
      score: Number(row.score) || 0,
      contributor: null,
    };
  });
}
