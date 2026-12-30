import { z } from "zod";
import { isAllowedResourceUrl } from "@/utils/googleDrive";

export const publicLinkSchema = z
  .object({
    url: z
      .string()
      .url("Invalid URL")
      .refine(
        isAllowedResourceUrl,
        "Invalid host: use a Google Drive, Docs, Sheets, or Slides link"
      ),
    branch: z
      .string()
      .min(1, "Branch is required")
      .max(100)
      .refine((v) => !/[<>]/.test(v), "Invalid branch"),
    semester: z
      .string()
      .min(1, "Semester is required")
      .max(20)
      .refine((v) => !/[<>]/.test(v), "Invalid semester"),
    type: z.enum(["NOTES", "SYLLABUS", "PYQ"]),
    subject: z
      .string()
      .max(100)
      .optional()
      .refine((v) => !v || !/[<>]/.test(v), "Invalid subject"),
    year: z
      .string()
      .max(4)
      .optional()
      .refine((v) => !v || /^\d{4}$/.test(v), "Year must be a valid 4-digit year"),
    fileSize: z
      .string()
      .max(20)
      .optional()
      .refine((v) => !v || !/[<>]/.test(v), "Invalid file size"),
    title: z
      .string()
      .min(1, "Title is required")
      .max(200)
      .refine((v) => !/[<>]/.test(v), "Title must not contain < or >"),
    description: z
      .string()
      .max(500)
      .optional()
      .refine((v) => !v || !/[<>]/.test(v), "Description must not contain < or >"),
  })
  .superRefine((data, ctx) => {
    if (data.type === "PYQ" && !data.year) {
      ctx.addIssue({
        code: "custom",
        path: ["year"],
        message: "Year is required for past questions",
      });
    }
  });

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
