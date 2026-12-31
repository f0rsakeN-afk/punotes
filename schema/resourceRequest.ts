import { z } from "zod";
import { ACADEMIC_BRANCHES, ACADEMIC_SEMESTERS } from "@/lib/academicOptions";

// Reject angle brackets and control characters while allowing normal
// multi-line notes (tab, newline, carriage return) from the textarea.
const unsafeTextPattern = /[<>]|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const optionalTrimmedText = (max: number, label: string) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim().length === 0 ? undefined : value,
    z
      .string({ error: `${label} must be text` })
      .trim()
      .max(max, { error: `${label} is too long` })
      .refine((value) => !unsafeTextPattern.test(value), {
        message: `${label} contains invalid characters`,
      })
      .optional()
  );

export const resourceRequestTypeSchema = z.enum(
  ["NOTES", "SYLLABUS", "PYQ"],
  { error: "Select a resource type" }
);

export const resourceRequestSchema = z
  .object({
    branch: z.enum(ACADEMIC_BRANCHES, { error: "Select a valid branch" }),
    semester: z.enum(ACADEMIC_SEMESTERS, { error: "Select a valid semester" }),
    type: resourceRequestTypeSchema,
    subject: optionalTrimmedText(100, "Subject"),
    note: optionalTrimmedText(500, "Note"),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.type !== "SYLLABUS" && !data.subject) {
      ctx.addIssue({
        code: "custom",
        path: ["subject"],
        message: "Subject is required for notes and past question requests",
      });
    }
  });

export type ResourceRequestInput = z.infer<typeof resourceRequestSchema>;
