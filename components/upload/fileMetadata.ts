import type { Branch } from "@/schema/upload";

export interface ExtractedFileMetadata {
  semester?: string;
  branch?: Branch;
  year?: string;
  subject?: string;
  title?: string;
}

const ROMAN_NUMERALS: Record<string, string> = {
  i: "1",
  ii: "2",
  iii: "3",
  iv: "4",
  v: "5",
  vi: "6",
  vii: "7",
  viii: "8",
};

const NUMBER_WORDS: Record<string, string> = {
  first: "1",
  second: "2",
  third: "3",
  fourth: "4",
  fifth: "5",
  sixth: "6",
  seventh: "7",
  eighth: "8",
};

const SEMESTER_TOKEN =
  "(?:0?([1-8])(?:st|nd|rd|th)?|(viii|vii|vi|iv|v|iii|ii|i)|(first|second|third|fourth|fifth|sixth|seventh|eighth))";

const SEMESTER_PATTERNS: RegExp[] = [
  new RegExp(`\\b(?:semester|sem)\\s*(?:no\\s*)?${SEMESTER_TOKEN}\\b`, "i"),
  new RegExp(`\\b${SEMESTER_TOKEN}\\s*(?:semester|sem)\\b`, "i"),
  /\bs\s*[-.#:]?\s*0?([1-8])\b/i,
];

const NUMBER_WORD_PATTERN =
  "(?:first|second|third|fourth|fifth|sixth|seventh|eighth)";

const BRANCH_PATTERNS: Array<{ pattern: RegExp; branch: Branch }> = [
  {
    pattern: /\b(?:bca|bachelor of computer applications?)\b/i,
    branch: "BCA",
  },
  {
    pattern: /\b(?:bit|bachelor of information technology)\b/i,
    branch: "BIT",
  },
  {
    pattern:
      /\b(?:electronics?(?:\s*(?:and|&)\s*communication)?|ece|ecc|bex)\b/i,
    branch: "Electronics and Communication",
  },
  { pattern: /\b(?:civil|bce)\b/i, branch: "Civil Engineering" },
  {
    pattern: /\b(?:electrical|electric)\b/i,
    branch: "Electrical Engineering",
  },
  {
    pattern: /\b(?:computer|computers|bct|cse|comp)\b/i,
    branch: "Computer Engineering",
  },
];

const BRANCH_STRIP_PATTERNS: RegExp[] = [
  /\b(?:computer|civil|electrical)\s+engineering\b/gi,
  /\belectronics?\s*(?:and|&)?\s*communication\b/gi,
  /\b(?:bca|bit|bct|bce|bex|ece|ecc|cse)\b/gi,
];

const YEAR_PATTERN = /\b((?:19|20)\d{2})\b/;

const NOISE_STRIP_PATTERNS: RegExp[] = [
  /\b(?:unit|units|chapter|chapters|part|parts|module|modules|ch|no)\s*(?:\d{1,2}(?:\s*(?:to|-|and)\s*\d{1,2})?|viii|vii|vi|iv|v|iii|ii|i)\b/gi,
];

const SUBJECT_NOISE_WORDS =
  /\b(?:notes?|assignments?|labs?|laboratory|practicals?|tutorials?|questions?|papers?|solutions?|answers?|exams?|examinations?|syllabus|complete|full|all|handwritten|typed|new|updated|copy|pyqs?|old|final)\b/gi;

const STANDALONE_ROMAN_OR_NUMBER =
  /\b(?:viii|vii|vi|iv|v|iii|ii|i|\d{1,2})\b/gi;

const GENERIC_NAME_TOKENS = new Set([
  "document",
  "doc",
  "docs",
  "scan",
  "scanned",
  "file",
  "files",
  "untitled",
  "download",
  "image",
  "img",
  "pdf",
  "docx",
  "upload",
  "new",
  "copy",
  "notes",
  "note",
  "assignment",
  "lab",
  "syllabus",
  "pyq",
  "pyqs",
  "question",
  "paper",
  "questions",
  "final",
  "complete",
  "full",
  "all",
  "updated",
  "handwritten",
  "typed",
  "to",
]);

function humanizeFileName(fileName: string): string {
  return fileName
    .replace(/\.[a-z0-9]{1,8}$/i, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/&/g, " and ")
    .replace(/[_\-.,()[\]{}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeSemester(raw: string): string | undefined {
  const value = raw.toLowerCase();
  if (/^0?[1-8]$/.test(value)) return value.replace(/^0/, "");
  if (ROMAN_NUMERALS[value]) return ROMAN_NUMERALS[value];
  if (NUMBER_WORDS[value]) return NUMBER_WORDS[value];
  return undefined;
}

function extractSemester(text: string): string | undefined {
  for (const pattern of SEMESTER_PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;
    const candidate = match[1] ?? match[2] ?? match[3];
    if (!candidate) continue;
    const semester = decodeSemester(candidate);
    if (semester) return semester;
  }
  return undefined;
}

function extractBranch(text: string): Branch | undefined {
  for (const { pattern, branch } of BRANCH_PATTERNS) {
    if (pattern.test(text)) return branch;
  }
  return undefined;
}

function extractYear(text: string): string | undefined {
  return text.match(YEAR_PATTERN)?.[1];
}

function removeSemesterTokens(text: string): string {
  let result = text;
  for (const pattern of SEMESTER_PATTERNS) {
    result = result.replace(new RegExp(pattern.source, "gi"), " ");
  }
  return result;
}

function removeBranchTokens(text: string): string {
  let result = text;
  for (const pattern of BRANCH_STRIP_PATTERNS) {
    result = result.replace(pattern, " ");
  }
  return result;
}

function removeTimelineTokens(text: string): string {
  return removeSemesterTokens(text)
    .replace(new RegExp(YEAR_PATTERN.source, "g"), " ")
    .replace(new RegExp(`\\b${NUMBER_WORD_PATTERN}\\b`, "gi"), " ")
    .replace(/[_\-.,()[\]{}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function collapseSpaces(text: string): string {
  return text.replace(/\s+/g, " ").replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, "");
}

function maybeTitleCase(text: string): string {
  if (!text || text !== text.toLowerCase()) return text;
  const smallWords = new Set([
    "and",
    "of",
    "in",
    "to",
    "for",
    "the",
    "with",
    "a",
    "an",
    "on",
    "at",
  ]);
  return text
    .split(" ")
    .map((word, index) => {
      if (!word) return word;
      if (index > 0 && smallWords.has(word)) return word;
      return word[0].toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function isGenericName(text: string): boolean {
  const tokens = text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;
  return tokens.every(
    (token) =>
      GENERIC_NAME_TOKENS.has(token) ||
      /^(?:\d{1,4}|i{1,3}|iv|v|vi{0,3}|ix|x)$/.test(token)
  );
}

function extractTitleAndSubject(cleanedBase: string): {
  title?: string;
  subject?: string;
} {
  const withoutTimeline = removeTimelineTokens(cleanedBase);
  const rawTitleSource = collapseSpaces(withoutTimeline);
  const strippedTitleSource = collapseSpaces(removeBranchTokens(rawTitleSource));

  // Prefer a title with branch codes removed ("BCA", "BCT") unless doing so
  // would leave only generic words (e.g. "BEE assignment I" keeps "BEE").
  const titleSource = !isGenericName(strippedTitleSource)
    ? strippedTitleSource
    : !isGenericName(rawTitleSource)
      ? rawTitleSource
      : "";
  if (!titleSource) return {};

  const title = maybeTitleCase(titleSource).slice(0, 200).trim() || undefined;
  if (!title) return {};

  let subjectSource = titleSource;
  for (const pattern of NOISE_STRIP_PATTERNS) {
    subjectSource = subjectSource.replace(pattern, " ");
  }
  subjectSource = subjectSource.replace(SUBJECT_NOISE_WORDS, " ");
  subjectSource = subjectSource.replace(STANDALONE_ROMAN_OR_NUMBER, " ");
  subjectSource = collapseSpaces(subjectSource);
  const subject = maybeTitleCase(subjectSource).slice(0, 100).trim() || undefined;

  return {
    title,
    subject: subject && !isGenericName(subject) ? subject : undefined,
  };
}

/**
 * Best-effort metadata extraction from a user's file name. This is purely
 * heuristic and runs instantly on the client; every field it suggests remains
 * editable before publishing.
 */
export function extractMetadataFromFilename(
  fileName: string
): ExtractedFileMetadata {
  const cleanedBase = humanizeFileName(fileName);
  if (!cleanedBase) return {};

  const fallback = cleanedBase
    .replace(/&/g, " and ")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const semester = extractSemester(fallback);
  const branch = extractBranch(fallback);
  const year = extractYear(fallback);
  const { title, subject } = extractTitleAndSubject(fallback);

  const result: ExtractedFileMetadata = {};
  if (semester) result.semester = semester;
  if (branch) result.branch = branch;
  if (year) result.year = year;
  if (title) result.title = title;
  if (subject) result.subject = subject;
  return result;
}
