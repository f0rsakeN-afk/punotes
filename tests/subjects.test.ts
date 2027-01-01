import { describe, expect, test } from "bun:test";

import {
  branchFromRouteParam,
  buildSubjectDirectory,
  buildSubjectSummaries,
  canonicalBranchLabel,
  canonicalSubjectSlug,
  cleanSubjectLabel,
  compareSemesterLabels,
  GENERAL_SUBJECT_LABEL,
  normalizeSemesterLabel,
  readmeMatchesSemester,
  readmeMatchesSubject,
  semesterSubjectsHref,
  subjectHref,
  subjectSlug,
} from "@/lib/subjects";

describe("subject labels and slugs", () => {
  test("cleans whitespace and falls back to General for blank subjects", () => {
    expect(cleanSubjectLabel("  Discrete   Structure ")).toBe(
      "Discrete Structure"
    );
    expect(cleanSubjectLabel("")).toBe(GENERAL_SUBJECT_LABEL);
    expect(cleanSubjectLabel(null)).toBe(GENERAL_SUBJECT_LABEL);
  });

  test("creates stable readable slugs for engineering notations", () => {
    expect(subjectSlug("CAD ")).toBe("cad");
    expect(subjectSlug("C++")).toBe("c-plus-plus");
    expect(subjectSlug("Data Structures & Algorithms")).toBe(
      "data-structures-and-algorithms"
    );
    expect(subjectSlug("C#")).toBe("c-sharp");
    expect(subjectSlug("  ")).toBe("general");
    expect(canonicalSubjectSlug("AI")).toBe("ai");
    expect(canonicalSubjectSlug("Discrete%20Structure")).toBe(
      "discrete-structure"
    );
    expect(canonicalSubjectSlug("")).toBe("");
  });

  test("merges case and whitespace variants with the common label", () => {
    const summaries = buildSubjectSummaries([
      { subject: "AI" },
      { subject: "ai" },
      { subject: "AI" },
      { subject: "CAD " },
      { subject: "CAD" },
      { subject: "" },
    ]);

    expect(summaries).toEqual([
      { slug: "ai", label: "AI", count: 3 },
      { slug: "cad", label: "CAD", count: 2 },
      { slug: "general", label: "General", count: 1 },
    ]);
  });
});

describe("branch and semester normalization", () => {
  test("handles encoded and hyphenated branch route segments", () => {
    expect(branchFromRouteParam("Computer%20Engineering")).toBe(
      "Computer Engineering"
    );
    expect(branchFromRouteParam("Computer-Engineering")).toBe(
      "Computer Engineering"
    );
    expect(canonicalBranchLabel("computer engineering")).toBe(
      "Computer Engineering"
    );
    expect(canonicalBranchLabel("Electronics-and-Communication")).toBe(
      "Electronics and Communication"
    );
    expect(canonicalBranchLabel("Unknown Branch")).toBe("Unknown Branch");
  });

  test("normalizes legacy semester whitespace and sorts numerically", () => {
    expect(normalizeSemesterLabel("2\n")).toBe("2");
    expect(normalizeSemesterLabel(" 10 ")).toBe("10");
    expect(["4", "10", "2", "1"].sort(compareSemesterLabels)).toEqual([
      "1",
      "2",
      "4",
      "10",
    ]);
  });
});

describe("subject directory", () => {
  test("groups notes by branch, semester, and canonical subject", () => {
    const directory = buildSubjectDirectory([
      { branch: "Computer Engineering", semester: "6", subject: "AI" },
      { branch: "computer engineering", semester: "6\n", subject: "ai" },
      { branch: "Computer Engineering", semester: "2", subject: "DSA" },
      { branch: "Civil Engineering", semester: "4", subject: "Hydraulics" },
      { branch: "", semester: "1", subject: "Skipped" },
    ]);

    expect(directory.totalNotes).toBe(4);
    expect(directory.totalSubjects).toBe(3);
    expect(directory.branches.map((branch) => branch.branch)).toEqual([
      "Civil Engineering",
      "Computer Engineering",
    ]);

    const computer = directory.branches[1];
    expect(computer.totalNotes).toBe(3);
    expect(computer.semesters.map((semester) => semester.semester)).toEqual([
      "2",
      "6",
    ]);
    expect(computer.semesters[1].subjects).toEqual([
      { slug: "ai", label: "ai", count: 2 },
    ]);
  });
});

describe("subject readme matching", () => {
  const scopedReadme = {
    slug: "dsa-guide",
    title: "DSA Guide",
    branch: "Computer Engineering",
    semester: "3",
  };
  const unscopedReadme = {
    slug: "kubernetes",
    title: "Kubernetes",
    branch: null,
    semester: null,
  };

  test("matches branch-scoped readmes to their semester", () => {
    expect(
      readmeMatchesSemester(scopedReadme, "Computer Engineering", "3")
    ).toBe(true);
    expect(
      readmeMatchesSemester(scopedReadme, "Computer Engineering", "4")
    ).toBe(false);
    expect(readmeMatchesSemester(unscopedReadme, "Computer Engineering", "3")).toBe(
      false
    );
  });

  test("attaches unscoped guides only when their slug matches the subject", () => {
    expect(
      readmeMatchesSubject(unscopedReadme, "Computer Engineering", "6", "kubernetes")
    ).toBe(true);
    expect(
      readmeMatchesSubject(unscopedReadme, "Computer Engineering", "6", "ai")
    ).toBe(false);
    expect(
      readmeMatchesSubject(unscopedReadme, "Computer Engineering", "6", "general")
    ).toBe(false);
    expect(
      readmeMatchesSubject(scopedReadme, "Computer Engineering", "3", "dsa")
    ).toBe(true);
  });
});

describe("subject routes", () => {
  test("builds encoded semester and subject hub links", () => {
    expect(
      semesterSubjectsHref("Computer Engineering", "6")
    ).toBe("/subjects/Computer%20Engineering/6");
    expect(
      subjectHref("Computer Engineering", "6", "oop-with-cpp")
    ).toBe("/subjects/Computer%20Engineering/6/oop-with-cpp");
  });
});
