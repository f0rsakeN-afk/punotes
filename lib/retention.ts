import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export const RETENTION_POLICY = {
  /** Usage events feed the 30-day demand view; keep a 90-day buffer. */
  usageEventDays: 90,
  /** Resolved requests keep a 180-day window for follow-up, then are pruned. */
  resolvedRequestDays: 180,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface RetentionCutoffs {
  usageEventsBefore: Date;
  resolvedRequestsBefore: Date;
}

export interface RetentionCleanupResult {
  dryRun: boolean;
  cutoffs: {
    usageEventsBefore: string;
    resolvedRequestsBefore: string;
  };
  usageEvents: number;
  resolvedRequests: number;
}

/**
 * Strict "older than" cutoffs. Rows exactly on the cutoff are retained.
 */
export function getRetentionCutoffs(now: Date = new Date()): RetentionCutoffs {
  return {
    usageEventsBefore: new Date(
      now.getTime() - RETENTION_POLICY.usageEventDays * DAY_MS
    ),
    resolvedRequestsBefore: new Date(
      now.getTime() - RETENTION_POLICY.resolvedRequestDays * DAY_MS
    ),
  };
}

/**
 * Open requests are never pruned. Resolved rows normally have `resolvedAt`;
 * the `updatedAt` fallback handles any legacy resolved row without it.
 */
export function buildRetentionWhere(cutoffs: RetentionCutoffs): {
  usageEvents: Prisma.UsageEventWhereInput;
  resolvedRequests: Prisma.ResourceRequestWhereInput;
} {
  return {
    usageEvents: {
      createdAt: { lt: cutoffs.usageEventsBefore },
    },
    resolvedRequests: {
      status: { in: ["FULFILLED", "DECLINED"] },
      OR: [
        { resolvedAt: { lt: cutoffs.resolvedRequestsBefore } },
        {
          resolvedAt: null,
          updatedAt: { lt: cutoffs.resolvedRequestsBefore },
        },
      ],
    },
  };
}

/**
 * Prune expired demand events and resolved resource requests.
 * With `dryRun`, counts what would be deleted without writing.
 */
export async function pruneExpiredData(
  options: { now?: Date; dryRun?: boolean } = {}
): Promise<RetentionCleanupResult> {
  const { now = new Date(), dryRun = false } = options;
  const cutoffs = getRetentionCutoffs(now);
  const where = buildRetentionWhere(cutoffs);

  if (dryRun) {
    const [usageEvents, resolvedRequests] = await Promise.all([
      prisma.usageEvent.count({ where: where.usageEvents }),
      prisma.resourceRequest.count({ where: where.resolvedRequests }),
    ]);
    return {
      dryRun: true,
      cutoffs: {
        usageEventsBefore: cutoffs.usageEventsBefore.toISOString(),
        resolvedRequestsBefore: cutoffs.resolvedRequestsBefore.toISOString(),
      },
      usageEvents,
      resolvedRequests,
    };
  }

  const [usageResult, requestResult] = await Promise.all([
    prisma.usageEvent.deleteMany({ where: where.usageEvents }),
    prisma.resourceRequest.deleteMany({ where: where.resolvedRequests }),
  ]);

  return {
    dryRun: false,
    cutoffs: {
      usageEventsBefore: cutoffs.usageEventsBefore.toISOString(),
      resolvedRequestsBefore: cutoffs.resolvedRequestsBefore.toISOString(),
    },
    usageEvents: usageResult.count,
    resolvedRequests: requestResult.count,
  };
}
