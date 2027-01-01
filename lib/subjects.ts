import { ACADEMIC_BRANCHES } from "@/lib/academicOptions";

export const GENERAL_SUBJECT_LABEL = "General";

export interface SubjectSummary {
  slug: string;
  label: string;
  count: number;
}

export interface SubjectDirectoryRow {
  branch?: string | null;
  semester?: string | null;
  subject?: string | null;
}

export interface SubjectDirectorySemester {
  semester: string;
  totalNotes: number;
  subjects: SubjectSummary[];
}

export interface SubjectDirectoryBranch {
  branch: string;
  totalNotes: number;
  totalSubjects: number;
  semesters: SubjectDirectorySemester[];
}

export interface SubjectDirectory {
  branches: SubjectDirectoryBranch[];
  totalNotes: number;
  totalSubjects: number;
}

export interface SubjectReadmeMetadata {
  slug: string;
  title: string;
  branch?: string | null;
  semester?: string | null;
}

/**
 * Clean a stored subject value for display. Older uploads can contain leading
 * or trailing whitespace, and one legacy row has an empty subject.
 */
export function cleanSubjectLabel(value: string | null | undefined): string {
  const cleaned = (value ?? "").replace(/\s+/g, " ").trim();
  return cleaned || GENERAL_SUBJECT_LABEL;
}

/**
 * Stable URL slug for a subject. Handles punctuation, diacritics, and common
 * engineering notations so links stay readable and shareable.
 */
export function subjectSlug(value: string | null | undefined): string {
  const label = cleanSubjectLabel(value);
  return (
    label
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/\+/g, " plus ")
      .replace(/#/g, " sharp ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "general"
  );
}

function pickMostCommonLabel(variants: Map<string, number>): string {
  return Array.from(variants.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  )[0][0];
}

/**
 * Merge case, spacing, and punctuation variants (for example "CAD " and
 * "CAD") into one subject entry. The most common spelling becomes the label.
 */
export function buildSubjectSummaries(
  rows: Array<{ subject: string | null | undefined }>
): SubjectSummary[] {
  const groups = new Map<string, Map<string, number>>();

  for (const row of rows) {
    const label = cleanSubjectLabel(row.subject);
    const slug = subjectSlug(label);
    const variants = groups.get(slug) ?? new Map<string, number>();
    variants.set(label, (variants.get(label) ?? 0) + 1);
    groups.set(slug, variants);
  }

  return Array.from(groups.entries())
    .map(([slug, variants]) => ({
      slug,
      label: pickMostCommonLabel(variants),
      count: Array.from(variants.values()).reduce(
        (sum, variantCount) => sum + variantCount,
        0
      ),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function decodeRouteSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Normalize the branch segment of a route. Existing notes URLs use either
 * encoded spaces or hyphenated branch names.
 */
export function branchFromRouteParam(value: string): string {
  return decodeRouteSegment(value).replace(/-/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Resolve a branch label to a known academic branch when possible, preserving
 * the canonical casing while remaining tolerant of route formatting.
 */
export function canonicalBranchLabel(value: string | null | undefined): string {
  const cleaned = branchFromRouteParam(String(value ?? ""));
  if (!cleaned) return "";
  const known = ACADEMIC_BRANCHES.find(
    (branch) => branch.toLowerCase() === cleaned.toLowerCase()
  );
  return known ?? cleaned;
}

export function normalizeSemesterLabel(
  value: string | number | null | undefined
): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

export function compareSemesterLabels(a: string, b: string): number {
  const aNumber = Number(a);
  const bNumber = Number(b);
  if (
    a.trim() !== "" &&
    b.trim() !== "" &&
    Number.isFinite(aNumber) &&
    Number.isFinite(bNumber)
  ) {
    return aNumber - bNumber;
  }
  return a.localeCompare(b);
}

export function canonicalSubjectSlug(value: string | null | undefined): string {
  const decoded = decodeRouteSegment(String(value ?? "")).trim();
  return decoded ? subjectSlug(decoded) : "";
}

/**
 * Build the branch -> semester -> subject directory used by /subjects.
 * Semesters are normalized so legacy values like "2\n" merge with "2".
 */
export function buildSubjectDirectory(
  rows: SubjectDirectoryRow[]
): SubjectDirectory {
  const branchGroups = new Map<
    string,
    {
      variants: Map<string, number>;
      semesters: Map<
        string,
        { subjectRows: Array<{ subject: string | null | undefined }>; totalNotes: number }
      >;
    }
  >();

  for (const row of rows) {
    const branch = canonicalBranchLabel(row.branch);
    const semester = normalizeSemesterLabel(row.semester);
    if (!branch || !semester) continue;

    const branchKey = branch.toLowerCase();
    let group = branchGroups.get(branchKey);
    if (!group) {
      group = { variants: new Map(), semesters: new Map() };
      branchGroups.set(branchKey, group);
    }
    group.variants.set(branch, (group.variants.get(branch) ?? 0) + 1);

    let semesterEntry = group.semesters.get(semester);
    if (!semesterEntry) {
      semesterEntry = { subjectRows: [], totalNotes: 0 };
      group.semesters.set(semester, semesterEntry);
    }
    semesterEntry.subjectRows.push({ subject: row.subject });
    semesterEntry.totalNotes += 1;
  }

  const branches = Array.from(branchGroups.values())
    .map((group) => {
      const branch = pickMostCommonLabel(group.variants);
      const semesters = Array.from(group.semesters.entries())
        .map(([semester, entry]) => ({
          semester,
          totalNotes: entry.totalNotes,
          subjects: buildSubjectSummaries(entry.subjectRows),
        }))
        .sort((a, b) => compareSemesterLabels(a.semester, b.semester));

      return {
        branch,
        totalNotes: semesters.reduce((sum, item) => sum + item.totalNotes, 0),
        totalSubjects: semesters.reduce(
          (sum, item) => sum + item.subjects.length,
          0
        ),
        semesters,
      };
    })
    .sort((a, b) => a.branch.localeCompare(b.branch));

  return {
    branches,
    totalNotes: branches.reduce((sum, branch) => sum + branch.totalNotes, 0),
    totalSubjects: branches.reduce(
      (sum, branch) => sum + branch.totalSubjects,
      0
    ),
  };
}

export function readmeMatchesSemester(
  readme: SubjectReadmeMetadata,
  branch: string,
  semester: string
): boolean {
  const readmeBranch = canonicalBranchLabel(readme.branch);
  const readmeSemester = normalizeSemesterLabel(readme.semester);
  const targetBranch = canonicalBranchLabel(branch);
  const targetSemester = normalizeSemesterLabel(semester);

  return Boolean(
    readmeBranch &&
      readmeSemester &&
      targetBranch &&
      targetSemester &&
      readmeBranch.toLowerCase() === targetBranch.toLowerCase() &&
      readmeSemester === targetSemester
  );
}

export function readmeMatchesSubject(
  readme: SubjectReadmeMetadata,
  branch: string,
  semester: string,
  subjectSlugValue: string
): boolean {
  if (readmeMatchesSemester(readme, branch, semester)) return true;

  const readmeBranch = String(readme.branch ?? "").trim();
  const readmeSemester = String(readme.semester ?? "").trim();
  if (readmeBranch || readmeSemester) return false;

  const target = canonicalSubjectSlug(subjectSlugValue);
  if (!target || target === subjectSlug(GENERAL_SUBJECT_LABEL)) return false;

  return (
    subjectSlug(readme.slug) === target || subjectSlug(readme.title) === target
  );
}

export function subjectHref(
  branch: string,
  semester: string,
  slug: string
): string {
  return `/subjects/${encodeURIComponent(branch)}/${encodeURIComponent(semester)}/${encodeURIComponent(slug)}`;
}

export function semesterSubjectsHref(
  branch: string,
  semester: string
): string {
  return `/subjects/${encodeURIComponent(branch)}/${encodeURIComponent(semester)}`;
}
