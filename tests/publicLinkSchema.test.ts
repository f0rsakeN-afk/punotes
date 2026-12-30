import { describe, expect, test } from "bun:test";

import { pageQuerySchema, publicLinkSchema } from "@/schema/publicLink";
import { notesSchema } from "@/schema/upload";

const validNotes = {
  url: "https://drive.google.com/file/d/abc123/view",
  branch: "Computer Engineering",
  semester: "3",
  type: "NOTES" as const,
  subject: "Data Structures",
  title: "Data Structures Notes",
  description: "Unit 1 to 5",
};

describe("publicLinkSchema", () => {
  test("accepts valid notes and PYQ submissions", () => {
    expect(publicLinkSchema.safeParse(validNotes).success).toBe(true);
    expect(
      publicLinkSchema.safeParse({
        ...validNotes,
        type: "PYQ",
        year: "2025",
        url: "https://ik.imagekit.io/punotes/file.pdf",
      }).success
    ).toBe(true);
  });

  test("requires a four-digit year for PYQ submissions", () => {
    const missing = publicLinkSchema.safeParse({
      ...validNotes,
      type: "PYQ",
    });
    expect(missing.success).toBe(false);
    if (!missing.success) {
      expect(missing.error.issues.some((issue) => issue.path[0] === "year")).toBe(
        true
      );
    }

    expect(
      publicLinkSchema.safeParse({ ...validNotes, type: "PYQ", year: "25" })
        .success
    ).toBe(false);
    expect(
      publicLinkSchema.safeParse({ ...validNotes, type: "PYQ", year: "20255" })
        .success
    ).toBe(false);
  });

  test("accepts Google Drive, Docs, and ImageKit URLs", () => {
    for (const url of [
      "https://drive.google.com/file/d/abc123/view",
      "https://docs.google.com/document/d/doc123/edit",
      "https://docs.google.com/spreadsheets/d/sheet123/edit",
      "https://docs.google.com/presentation/d/slides123/edit",
      "https://ik.imagekit.io/punotes/file.pdf",
    ]) {
      expect(publicLinkSchema.safeParse({ ...validNotes, url }).success).toBe(
        true
      );
    }

    expect(
      notesSchema.safeParse({
        name: "Notes",
        subject: "DSA",
        branch: "Computer Engineering",
        semester: "3",
        fileSize: "1MB",
        url: "https://docs.google.com/document/d/doc123/edit",
      }).success
    ).toBe(true);
  });

  test("rejects unsupported hosts and malformed URLs", () => {
    for (const url of [
      "http://drive.google.com/file/d/abc",
      "https://drive.google.com.evil.test/file/d/abc",
      "https://docs.google.com.evil.test/document/d/doc123/edit",
      "https://drive.google.com/drive/folders/folder123",
      "https://evil.test/file",
      "javascript:alert(1)",
      "not-a-url",
    ]) {
      expect(
        publicLinkSchema.safeParse({ ...validNotes, url }).success
      ).toBe(false);
    }
  });

  test("rejects angle brackets and overlength text fields", () => {
    expect(
      publicLinkSchema.safeParse({ ...validNotes, title: "Notes <script>" })
        .success
    ).toBe(false);
    expect(
      publicLinkSchema.safeParse({ ...validNotes, subject: "C++ > Java" }).success
    ).toBe(false);
    expect(
      publicLinkSchema.safeParse({ ...validNotes, branch: "BCA<b>" }).success
    ).toBe(false);
    expect(
      publicLinkSchema.safeParse({ ...validNotes, semester: "1<" }).success
    ).toBe(false);
    expect(
      publicLinkSchema.safeParse({ ...validNotes, description: "x".repeat(501) })
        .success
    ).toBe(false);
    expect(
      publicLinkSchema.safeParse({ ...validNotes, title: "" }).success
    ).toBe(false);
  });
});

describe("pageQuerySchema", () => {
  test("applies defaults and coerces numeric strings", () => {
    expect(pageQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(pageQuerySchema.parse({ page: "3", limit: "50" })).toEqual({
      page: 3,
      limit: 50,
    });
  });

  test("rejects out-of-range and non-integer pages", () => {
    for (const input of [
      { page: "0" },
      { page: "1001" },
      { page: "1.5" },
      { page: "abc" },
      { limit: "0" },
      { limit: "51" },
      { limit: "2.5" },
    ]) {
      expect(pageQuerySchema.safeParse(input).success).toBe(false);
    }
  });
});
