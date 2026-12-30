import { z } from "zod";
import { isAllowedResourceUrl } from "@/utils/googleDrive";

export const BranchEnum = z.enum(
  [
    "Computer Engineering",
    "Civil Engineering",
    "Electrical Engineering",
    "Electronics and Communication",
    "BCA",
    "BIT",
  ],
  { error: "Select a branch" }
);

export type Branch = z.infer<typeof BranchEnum>;

const resourceUrlSchema = z
  .url("Invalid URL")
  .refine(
    isAllowedResourceUrl,
    "Invalid host: only Google Drive, Google Docs, and ImageKit allowed"
  );

const semesterSchema = z
  .string()
  .trim()
  .min(1, "Select a semester")
  .max(20, "Semester is too long");

const fileSizeSchema = z
  .string()
  .trim()
  .min(1, "File size is required")
  .max(20, "File size is too long");

export const syllabusSchema = z.object({
  semester: semesterSchema,
  branch: BranchEnum,
  fileSize: fileSizeSchema,
  url: resourceUrlSchema,
});

export const pyqSchema = z.object({
  semester: semesterSchema,
  year: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter a valid 4-digit year"),
  branch: BranchEnum,
  fileSize: fileSizeSchema,
  url: resourceUrlSchema,
});

export const notesSchema = z.object({
  semester: semesterSchema,
  branch: BranchEnum,
  fileSize: fileSizeSchema,
  name: z
    .string()
    .trim()
    .min(1, "Enter a title for the notes")
    .max(200, "Title is too long"),
  url: resourceUrlSchema,
  subject: z
    .string()
    .trim()
    .min(1, "Enter the subject")
    .max(100, "Subject is too long"),
});

export const readmeSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(10000),
  branch: BranchEnum,
  semester: z.string().min(1).max(20),
});

export type NotesInput = z.infer<typeof notesSchema>;
export type SyllabusInput = z.infer<typeof syllabusSchema>;
export type PyqInput = z.infer<typeof pyqSchema>;
export type ReadmeInput = z.infer<typeof readmeSchema>;
