import { describe, expect, test } from "bun:test";

import {
  buildRetentionWhere,
  getRetentionCutoffs,
  RETENTION_POLICY,
} from "@/lib/retention";

describe("retention policy", () => {
  test("keeps a 90-day usage window and 180-day resolved request window", () => {
    expect(RETENTION_POLICY.usageEventDays).toBe(90);
    expect(RETENTION_POLICY.resolvedRequestDays).toBe(180);
  });

  test("computes strict cutoffs relative to now", () => {
    const now = new Date("2026-12-31T12:00:00.000Z");
    const cutoffs = getRetentionCutoffs(now);
    expect(cutoffs.usageEventsBefore.toISOString()).toBe(
      "2026-10-02T12:00:00.000Z"
    );
    expect(cutoffs.resolvedRequestsBefore.toISOString()).toBe(
      "2026-07-04T12:00:00.000Z"
    );
  });

  test("only targets resolved/declined requests older than the cutoff", () => {
    const cutoffs = getRetentionCutoffs(new Date("2026-12-31T12:00:00.000Z"));
    const where = buildRetentionWhere(cutoffs);

    expect(where.usageEvents).toEqual({
      createdAt: { lt: cutoffs.usageEventsBefore },
    });
    expect(where.resolvedRequests).toEqual({
      status: { in: ["FULFILLED", "DECLINED"] },
      OR: [
        { resolvedAt: { lt: cutoffs.resolvedRequestsBefore } },
        {
          resolvedAt: null,
          updatedAt: { lt: cutoffs.resolvedRequestsBefore },
        },
      ],
    });

    expect(JSON.stringify(where.resolvedRequests)).not.toContain('"OPEN"');
  });
});
