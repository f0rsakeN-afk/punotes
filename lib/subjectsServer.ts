import "server-only";

import prisma from "@/lib/prisma";
import { buildCacheKey, getCachedOrSet } from "@/lib/cache";
import { attachPublicContributors } from "@/lib/publicLinks";
import type { PublicUserProfile } from "@/lib/userProfile";
import {
  branchFromRouteParam,
  buildSubjectDirectory,
  buildSubjectSummaries,
  canonicalBranchLabel,
  canonicalSubjectSlug,
  normalizeSemesterLabel,
  readmeMatchesSemester,
  readmeMatchesSubject,
  subjectSlug,
  type SubjectDirectory,
  type SubjectDirectoryRow,
  type SubjectReadmeMetadata,
  type SubjectSummary,
} from "@/lib/subjects";

const DIRECTORY_CACHE_KEY = buildCacheKey("subjects", "directory");
const DIRECTORY_CACHE_TTL = 3600;
const SEMESTER_CACHE_TTL = 86400;

export interface SubjectNoteBase {
  id: string;
  name: string;
  subject: string;
  fileSize: string;
  url: string;
  createdAt: string;
  branch: string;
  semester: string;
}

export interface SubjectPyqBase {
  id: string;
  year: string;
  fileSize: string;
  url: string;
  createdAt: string;
  branch: string;
  semester: string;
}

export interface SubjectSyllabusBase {
  id: string;
  fileSize: string;
  url: string;
  createdAt: string;
  branch: string;
  semester: string;
}

export type SubjectNote = SubjectNoteBase & {
  contributor: PublicUserProfile | null;
};

export type SubjectPyq = SubjectPyqBase & {
  contributor: PublicUserProfile | null;
};

export type SubjectSyllabus = SubjectSyllabusBase & {
  contributor: PublicUserProfile | null;
};

export type SubjectReadme = SubjectReadmeMetadata & {
  createdAt: string;
};

interface CachedSemesterData {
  branch: string;
  semester: string;
  notes: SubjectNoteBase[];
  pyqs: SubjectPyqBase[];
  syllabus: SubjectSyllabusBase[];
  readmes: SubjectReadme[];
}

function semesterCacheKey(branch: string, semester: string): string {
  return buildCacheKey("subjects", "semester", branch, semester);
}

function toIsoDate(value: Date | string): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

export async function getSubjectDirectory(): Promise<SubjectDirectory> {
  const rows = await getCachedOrSet<SubjectDirectoryRow[]>(
    DIRECTORY_CACHE_KEY,
    () =>
      prisma.notes.findMany({
        select: { branch: true, semester: true, subject: true },
      }),
    { expire: DIRECTORY_CACHE_TTL }
  );

  return buildSubjectDirectory(Array.isArray(rows) ? rows : []);
}

async function getCachedSemesterData(
  branchParam: string,
  semesterParam: string
): Promise<CachedSemesterData | null> {
  const branch = canonicalBranchLabel(branchFromRouteParam(branchParam));
  const semester = normalizeSemesterLabel(semesterParam);
  if (!branch || !semester) return null;

  return getCachedOrSet<CachedSemesterData | null>(
    semesterCacheKey(branch, semester),
    async () => {
      const [noteRows, pyqRows, syllabusRows, readmeRows] = await Promise.all([
        prisma.notes.findMany({
          where: {
            branch: { equals: branch, mode: "insensitive" },
          },
          select: {
            id: true,
            name: true,
            subject: true,
            fileSize: true,
            url: true,
            createdAt: true,
            branch: true,
            semester: true,
          },
          orderBy: { createdAt: "asc" },
        }),
        prisma.pYQ.findMany({
          where: {
            branch: { equals: branch, mode: "insensitive" },
          },
          select: {
            id: true,
            year: true,
            fileSize: true,
            url: true,
            createdAt: true,
            branch: true,
            semester: true,
          },
          orderBy: { createdAt: "asc" },
        }),
        prisma.syllabus.findMany({
          where: {
            branch: { equals: branch, mode: "insensitive" },
          },
          select: {
            id: true,
            fileSize: true,
            url: true,
            createdAt: true,
            branch: true,
            semester: true,
          },
          orderBy: { createdAt: "asc" },
        }),
        prisma.readme.findMany({
          select: {
            slug: true,
            title: true,
            branch: true,
            semester: true,
            createdAt: true,
          },
          orderBy: { createdAt: "asc" },
        }),
      ]);

      const notes: SubjectNoteBase[] = noteRows
        .filter((row) => normalizeSemesterLabel(row.semester) === semester)
        .map((row) => ({
          ...row,
          subject: row.subject ?? "",
          branch: row.branch.trim(),
          semester,
          createdAt: toIsoDate(row.createdAt),
        }));

      const pyqs: SubjectPyqBase[] = pyqRows
        .filter((row) => normalizeSemesterLabel(row.semester) === semester)
        .map((row) => ({
          ...row,
          branch: row.branch.trim(),
          semester,
          createdAt: toIsoDate(row.createdAt),
        }));

      const syllabus: SubjectSyllabusBase[] = syllabusRows
        .filter((row) => normalizeSemesterLabel(row.semester) === semester)
        .map((row) => ({
          ...row,
          branch: row.branch.trim(),
          semester,
          createdAt: toIsoDate(row.createdAt),
        }));

      const readmes: SubjectReadme[] = readmeRows.map((row) => ({
        slug: row.slug,
        title: row.title,
        branch: row.branch?.trim() || null,
        semester: normalizeSemesterLabel(row.semester) || null,
        createdAt: toIsoDate(row.createdAt),
      }));

      const resolvedBranch =
        notes[0]?.branch || pyqs[0]?.branch || syllabus[0]?.branch || branch;

      const hasRelevantReadme = readmes.some((readme) =>
        readmeMatchesSemester(readme, resolvedBranch, semester)
      );
      if (
        notes.length === 0 &&
        pyqs.length === 0 &&
        syllabus.length === 0 &&
        !hasRelevantReadme
      ) {
        return null;
      }

      return {
        branch: resolvedBranch,
        semester,
        notes,
        pyqs,
        syllabus,
        readmes,
      };
    },
    { expire: SEMESTER_CACHE_TTL }
  );
}

export interface SemesterSubjectOverview {
  branch: string;
  semester: string;
  subjects: SubjectSummary[];
  totalNotes: number;
  pyqs: SubjectPyq[];
  syllabus: SubjectSyllabus[];
  readmes: SubjectReadme[];
}

export async function getSemesterOverview(
  branchParam: string,
  semesterParam: string
): Promise<SemesterSubjectOverview | null> {
  const data = await getCachedSemesterData(branchParam, semesterParam);
  if (!data) return null;

  const subjects = buildSubjectSummaries(
    data.notes.map((note) => ({ subject: note.subject }))
  );
  const [pyqs, syllabus] = await Promise.all([
    attachPublicContributors("PYQ", data.pyqs),
    attachPublicContributors("SYLLABUS", data.syllabus),
  ]);
  const readmes = data.readmes.filter((readme) =>
    readmeMatchesSemester(readme, data.branch, data.semester)
  );

  if (
    subjects.length === 0 &&
    pyqs.length === 0 &&
    syllabus.length === 0 &&
    readmes.length === 0
  ) {
    return null;
  }

  return {
    branch: data.branch,
    semester: data.semester,
    subjects,
    totalNotes: data.notes.length,
    pyqs,
    syllabus,
    readmes,
  };
}

export interface SubjectHubData {
  branch: string;
  semester: string;
  subject: SubjectSummary;
  notes: SubjectNote[];
  pyqs: SubjectPyq[];
  syllabus: SubjectSyllabus[];
  readmes: SubjectReadme[];
  relatedSubjects: SubjectSummary[];
  totalNotesInSemester: number;
}

export async function getSubjectHub(
  branchParam: string,
  semesterParam: string,
  subjectParam: string
): Promise<SubjectHubData | null> {
  const data = await getCachedSemesterData(branchParam, semesterParam);
  if (!data) return null;

  const targetSlug = canonicalSubjectSlug(subjectParam);
  if (!targetSlug) return null;

  const subjects = buildSubjectSummaries(
    data.notes.map((note) => ({ subject: note.subject }))
  );
  const subject = subjects.find((entry) => entry.slug === targetSlug);
  if (!subject) return null;

  const subjectNotes = data.notes.filter(
    (note) => subjectSlug(note.subject) === subject.slug
  );
  const [notes, pyqs, syllabus] = await Promise.all([
    attachPublicContributors("NOTES", subjectNotes),
    attachPublicContributors("PYQ", data.pyqs),
    attachPublicContributors("SYLLABUS", data.syllabus),
  ]);
  const readmes = data.readmes.filter((readme) =>
    readmeMatchesSubject(
      readme,
      data.branch,
      data.semester,
      subject.slug
    )
  );
  const relatedSubjects = subjects
    .filter((entry) => entry.slug !== subject.slug)
    .sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label)
    );

  return {
    branch: data.branch,
    semester: data.semester,
    subject,
    notes,
    pyqs,
    syllabus,
    readmes,
    relatedSubjects,
    totalNotesInSemester: data.notes.length,
  };
}
