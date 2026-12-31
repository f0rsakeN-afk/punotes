import { describe, expect, test } from "bun:test";

import {
  ACADEMIC_BRANCHES,
  ACADEMIC_SEMESTERS,
  normalizeAcademicBranch,
  normalizeAcademicSemester,
  normalizeStudyPreference,
  notesHrefForPreference,
  requestHrefForPreference,
  studyPreferenceFromUser,
} from "@/lib/academicOptions";
import { preferencesSchema } from "@/schema/preferencesSchema";

describe("study preference normalization", () => {
  test("accepts only canonical branch and semester values", () => {
    expect(ACADEMIC_BRANCHES).toContain("Computer Engineering");
    expect(ACADEMIC_SEMESTERS).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);

    expect(normalizeAcademicBranch(" BCA ")).toBe("BCA");
    expect(normalizeAcademicBranch("computer engineering")).toBeNull();
    expect(normalizeAcademicBranch("Unknown")).toBeNull();
    expect(normalizeAcademicBranch(5)).toBeNull();

    expect(normalizeAcademicSemester(" 8 ")).toBe("8");
    expect(normalizeAcademicSemester("9")).toBeNull();
    expect(normalizeAcademicSemester(3)).toBeNull();
  });

  test("requires both values for a usable preference", () => {
    expect(
      normalizeStudyPreference("Civil Engineering", "4")
    ).toEqual({
      branch: "Civil Engineering",
      semester: "4",
    });
    expect(normalizeStudyPreference("Civil Engineering", null)).toBeNull();
    expect(normalizeStudyPreference("", "4")).toBeNull();
    expect(normalizeStudyPreference("Civil Engineering", "0")).toBeNull();
  });

  test("reads preferences from DB-shaped users and ignores partial values", () => {
    expect(
      studyPreferenceFromUser({
        preferredBranch: "BIT",
        preferredSemester: "6",
      })
    ).toEqual({ branch: "BIT", semester: "6" });
    expect(
      studyPreferenceFromUser({ preferredBranch: "BIT", preferredSemester: null })
    ).toBeNull();
    expect(studyPreferenceFromUser(null)).toBeNull();
    expect(studyPreferenceFromUser(undefined)).toBeNull();
  });

  test("validates strict PATCH payloads", () => {
    expect(
      preferencesSchema.safeParse({
        branch: "Electrical Engineering",
        semester: "2",
      }).success
    ).toBe(true);
    expect(
      preferencesSchema.safeParse({
        branch: "Electrical Engineering",
        semester: "2",
        userId: "secret",
      }).success
    ).toBe(false);
    expect(
      preferencesSchema.safeParse({ branch: "Not a branch", semester: "2" })
        .success
    ).toBe(false);
  });
});

describe("academic links", () => {
  test("builds canonical notes and request links", () => {
    expect(
      notesHrefForPreference({
        branch: "Computer Engineering",
        semester: "3",
      })
    ).toBe("/pdfs/Computer%20Engineering/3");

    const requestHref = requestHrefForPreference({
      branch: "Computer Engineering",
      semester: "3",
      type: "NOTES",
      subject: "Data Structures",
    });
    const url = new URL(requestHref, "https://punotes.test");
    expect(url.pathname).toBe("/requests");
    expect(url.searchParams.get("branch")).toBe("Computer Engineering");
    expect(url.searchParams.get("semester")).toBe("3");
    expect(url.searchParams.get("type")).toBe("NOTES");
    expect(url.searchParams.get("subject")).toBe("Data Structures");

    expect(requestHrefForPreference({})).toBe("/requests");
  });
});
