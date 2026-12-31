import { describe, expect, test } from "bun:test";

import {
  CLIENT_USAGE_EVENT_TYPES,
  isClientUsageEventType,
  normalizeSearchQuery,
} from "@/lib/usageEvents";
import { AUDIT_ACTIONS, isAuditAction } from "@/lib/audit";

describe("usage event helpers", () => {
  test("only client event types can be submitted by clients", () => {
    expect(CLIENT_USAGE_EVENT_TYPES).toEqual([
      "SHARE_CLICK",
      "COPY_LINK",
      "RESOURCE_PREVIEW",
      "OUTBOUND_OPEN",
    ]);
    expect(isClientUsageEventType("COPY_LINK")).toBe(true);
    expect(isClientUsageEventType("SEARCH_ZERO_RESULT")).toBe(false);
    expect(isClientUsageEventType("RESOURCE_REQUEST")).toBe(false);
    expect(isClientUsageEventType(42)).toBe(false);
  });

  test("normalizes zero-result searches", () => {
    expect(normalizeSearchQuery("  Data   Structures ")).toBe(
      "data structures"
    );
    expect(normalizeSearchQuery("C++ <Algorithms>\u0000")).toBe(
      "c++ algorithms"
    );
    expect(normalizeSearchQuery(" \u0007\u0008 ")).toBeNull();
    expect(normalizeSearchQuery(123)).toBeNull();
    expect(normalizeSearchQuery(undefined)).toBeNull();
  });

  test("drops email-like searches and bounds query length", () => {
    expect(normalizeSearchQuery("student@example.com")).toBeNull();
    expect(normalizeSearchQuery("contact me at a@b.co")).toBeNull();

    const long = normalizeSearchQuery("a".repeat(200));
    expect(long).not.toBeNull();
    expect(long?.length).toBe(80);
  });
});

describe("audit actions", () => {
  test("whitelists the new resource request admin actions", () => {
    expect(AUDIT_ACTIONS).toContain("RESOURCE_REQUEST_FULFILL");
    expect(AUDIT_ACTIONS).toContain("RESOURCE_REQUEST_DECLINE");
    expect(AUDIT_ACTIONS).toContain("RESOURCE_REQUEST_REOPEN");
    expect(isAuditAction("RESOURCE_REQUEST_FULFILL")).toBe(true);
    expect(isAuditAction("RESOURCE_REQUEST_DELETE")).toBe(false);
  });
});
