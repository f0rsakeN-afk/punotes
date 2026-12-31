import { describe, expect, test } from "bun:test";

import {
  ADMIN_RESOURCE_REQUEST_SELECT,
  parseResourceRequestPrefill,
  serializeAdminResourceRequest,
  serializeAdminResourceRequests,
  type AdminResourceRequestRow,
} from "@/lib/resourceRequests";
import { resourceRequestSchema } from "@/schema/resourceRequest";

describe("resourceRequestSchema", () => {
  test("accepts and trims valid requests", () => {
    const result = resourceRequestSchema.safeParse({
      branch: "BCA",
      semester: "5",
      type: "NOTES",
      subject: "  Operating Systems  ",
      note: "  Unit 3 and 4\n  with examples  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        branch: "BCA",
        semester: "5",
        type: "NOTES",
        subject: "Operating Systems",
        note: "Unit 3 and 4\n  with examples",
      });
    }
  });

  test("requires a subject for notes and PYQs but not syllabus", () => {
    expect(
      resourceRequestSchema.safeParse({
        branch: "BIT",
        semester: "2",
        type: "NOTES",
      }).success
    ).toBe(false);
    expect(
      resourceRequestSchema.safeParse({
        branch: "BIT",
        semester: "2",
        type: "PYQ",
        subject: "   ",
      }).success
    ).toBe(false);
    expect(
      resourceRequestSchema.safeParse({
        branch: "BIT",
        semester: "2",
        type: "SYLLABUS",
        subject: "",
      }).success
    ).toBe(true);
  });

  test("rejects invalid options, unknown fields, and unsafe text", () => {
    expect(
      resourceRequestSchema.safeParse({
        branch: "Unknown",
        semester: "2",
        type: "NOTES",
        subject: "Math",
      }).success
    ).toBe(false);
    expect(
      resourceRequestSchema.safeParse({
        branch: "BIT",
        semester: "9",
        type: "NOTES",
        subject: "Math",
      }).success
    ).toBe(false);
    expect(
      resourceRequestSchema.safeParse({
        branch: "BIT",
        semester: "2",
        type: "NOTES",
        subject: "Math",
        userId: "abc",
      }).success
    ).toBe(false);
    expect(
      resourceRequestSchema.safeParse({
        branch: "BIT",
        semester: "2",
        type: "NOTES",
        subject: "<script>alert(1)</script>",
      }).success
    ).toBe(false);
    expect(
      resourceRequestSchema.safeParse({
        branch: "BIT",
        semester: "2",
        type: "NOTES",
        subject: "Math",
        note: "x".repeat(501),
      }).success
    ).toBe(false);
    expect(
      resourceRequestSchema.safeParse({
        branch: "BIT",
        semester: "2",
        type: "NOTES",
        subject: "Math",
        note: "bad\u0000text",
      }).success
    ).toBe(false);
  });
});

describe("resource request prefill parsing", () => {
  test("keeps valid values and drops invalid ones", () => {
    expect(
      parseResourceRequestPrefill({
        branch: "Computer Engineering",
        semester: "3",
        type: "PYQ",
        subject: "  Data <Structures>\u0000 ",
      })
    ).toEqual({
      branch: "Computer Engineering",
      semester: "3",
      type: "PYQ",
      subject: "Data Structures",
    });

    expect(
      parseResourceRequestPrefill({
        branch: "Made Up",
        semester: "99",
        type: "VIDEO",
        subject: ["x".repeat(150)],
      })
    ).toEqual({ subject: "x".repeat(100) });
  });

  test("uses the first value when query params repeat", () => {
    expect(
      parseResourceRequestPrefill({
        branch: ["BCA", "BIT"],
        semester: ["4", "5"],
        type: ["NOTES", "PYQ"],
      })
    ).toEqual({
      branch: "BCA",
      semester: "4",
      type: "NOTES",
    });
  });
});

describe("admin resource request serialization", () => {
  test("selects only whitelisted columns", () => {
    expect(Object.keys(ADMIN_RESOURCE_REQUEST_SELECT).sort()).toEqual([
      "branch",
      "createdAt",
      "id",
      "note",
      "resolutionNote",
      "resolvedAt",
      "semester",
      "status",
      "subject",
      "type",
      "updatedAt",
    ]);
    for (const forbidden of ["userId", "resolvedBy", "requesterId", "email"]) {
      expect(Object.keys(ADMIN_RESOURCE_REQUEST_SELECT)).not.toContain(forbidden);
    }
  });

  test("serializes safe fields and strips internal/unknown fields", () => {
    const createdAt = new Date("2026-12-01T10:00:00.000Z");
    const row = {
      id: "req-1",
      branch: "BCA",
      semester: "5",
      type: "NOTES",
      subject: "Operating Systems",
      note: "Need unit 3",
      status: "OPEN",
      resolutionNote: null,
      resolvedAt: null,
      createdAt,
      updatedAt: createdAt,
      userId: "internal-user-id",
      resolvedBy: "internal-admin-id",
      requester: { email: "student@example.com" },
    } as unknown as AdminResourceRequestRow;

    const serialized = serializeAdminResourceRequest(row);
    expect(serialized).toEqual({
      id: "req-1",
      branch: "BCA",
      semester: "5",
      type: "NOTES",
      subject: "Operating Systems",
      note: "Need unit 3",
      status: "OPEN",
      resolutionNote: null,
      resolvedAt: null,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    });
    expect(Object.keys(serialized)).not.toContain("userId");
    expect(Object.keys(serialized)).not.toContain("resolvedBy");
    expect(serializeAdminResourceRequests([row])).toEqual([serialized]);
  });

  test("bounds and normalizes text fields when serializing", () => {
    const serialized = serializeAdminResourceRequest({
      id: "req-2",
      branch: "B".repeat(200),
      semester: "S".repeat(50),
      type: "SYLLABUS",
      subject: "s".repeat(200),
      note: "n".repeat(600),
      status: "FULFILLED",
      resolutionNote: "r".repeat(600),
      resolvedAt: "2026-12-02T00:00:00.000Z",
      createdAt: "not-a-date",
      updatedAt: new Date("2026-12-02T00:00:00.000Z"),
    } as unknown as AdminResourceRequestRow);

    expect(serialized.branch.length).toBe(100);
    expect(serialized.semester.length).toBe(20);
    expect(serialized.subject?.length).toBe(100);
    expect(serialized.note?.length).toBe(500);
    expect(serialized.resolutionNote?.length).toBe(500);
    expect(serialized.createdAt).toBe(new Date(0).toISOString());
    expect(serialized.resolvedAt).toBe("2026-12-02T00:00:00.000Z");
  });
});
