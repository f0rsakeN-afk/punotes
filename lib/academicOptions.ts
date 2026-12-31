export const ACADEMIC_BRANCHES = [
  "Computer Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Electronics and Communication",
  "BCA",
  "BIT",
] as const;

export type AcademicBranch = (typeof ACADEMIC_BRANCHES)[number];

export const ACADEMIC_SEMESTERS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
] as const;

export type AcademicSemester = (typeof ACADEMIC_SEMESTERS)[number];

export interface StudyPreference {
  branch: AcademicBranch;
  semester: AcademicSemester;
}

const BRANCH_SET = new Set<string>(ACADEMIC_BRANCHES);
const SEMESTER_SET = new Set<string>(ACADEMIC_SEMESTERS);

export function isAcademicBranch(value: unknown): value is AcademicBranch {
  return typeof value === "string" && BRANCH_SET.has(value);
}

export function isAcademicSemester(value: unknown): value is AcademicSemester {
  return typeof value === "string" && SEMESTER_SET.has(value);
}

export function normalizeAcademicBranch(value: unknown): AcademicBranch | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return BRANCH_SET.has(trimmed) ? (trimmed as AcademicBranch) : null;
}

export function normalizeAcademicSemester(
  value: unknown
): AcademicSemester | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return SEMESTER_SET.has(trimmed) ? (trimmed as AcademicSemester) : null;
}

/**
 * Validate a persisted or submitted branch/semester pair. Both values must be
 * canonical options; partial or unknown values are discarded instead of being
 * used to query or render personalized content.
 */
export function normalizeStudyPreference(
  branch: unknown,
  semester: unknown
): StudyPreference | null {
  const safeBranch = normalizeAcademicBranch(branch);
  const safeSemester = normalizeAcademicSemester(semester);
  if (!safeBranch || !safeSemester) return null;
  return { branch: safeBranch, semester: safeSemester };
}

export function studyPreferenceFromUser(
  user:
    | {
        preferredBranch?: unknown;
        preferredSemester?: unknown;
      }
    | null
    | undefined
): StudyPreference | null {
  if (!user) return null;
  return normalizeStudyPreference(user.preferredBranch, user.preferredSemester);
}

export function notesHrefForPreference(preference: StudyPreference): string {
  return `/pdfs/${encodeURIComponent(preference.branch)}/${preference.semester}`;
}

export function requestHrefForPreference(
  preference: Partial<StudyPreference> & { type?: string; subject?: string }
): string {
  const params = new URLSearchParams();
  if (preference.branch) params.set("branch", preference.branch);
  if (preference.semester) params.set("semester", preference.semester);
  if (preference.type) params.set("type", preference.type);
  if (preference.subject) params.set("subject", preference.subject);
  const query = params.toString();
  return query ? `/requests?${query}` : "/requests";
}
