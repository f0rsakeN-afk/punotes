import { z } from "zod";
import { ACADEMIC_BRANCHES, ACADEMIC_SEMESTERS } from "@/lib/academicOptions";

export const preferencesSchema = z
  .object({
    branch: z.enum(ACADEMIC_BRANCHES, { error: "Select a valid branch" }),
    semester: z.enum(ACADEMIC_SEMESTERS, { error: "Select a valid semester" }),
  })
  .strict();

export type PreferencesInput = z.infer<typeof preferencesSchema>;
