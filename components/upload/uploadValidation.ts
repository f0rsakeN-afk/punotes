import {
  MAX_UPLOAD_SIZE_BYTES,
  MAX_UPLOAD_SIZE_MB,
  formatUploadSize,
} from "@/lib/uploadLimits";

export const ACCEPTED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "application/x-pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ACCEPT_ATTR =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const ALLOWED_EXTENSIONS = [".pdf", ".docx"] as const;
const GENERIC_MIME_TYPES = new Set([
  "",
  "application/octet-stream",
  "application/zip",
]);

export const SEMESTER_OPTIONS = Array.from({ length: 8 }, (_, index) => ({
  label: `Semester ${index + 1}`,
  value: String(index + 1),
}));

export function validateUploadFile(file: File): string | null {
  const name = (file.name ?? "").toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) =>
    name.endsWith(ext)
  );
  const mimeType = (file.type ?? "").toLowerCase();
  const mimeLooksSupported =
    GENERIC_MIME_TYPES.has(mimeType) ||
    (ACCEPTED_UPLOAD_MIME_TYPES as readonly string[]).includes(mimeType);

  if (!hasAllowedExtension || !mimeLooksSupported) {
    return "Only PDF and DOCX files are supported.";
  }

  if (file.size === 0) {
    return "This file is empty. Choose a valid PDF or DOCX file.";
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return `File is too large (${formatUploadSize(file.size)}). Maximum size is ${MAX_UPLOAD_SIZE_MB} MB.`;
  }

  return null;
}
