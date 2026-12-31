import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "./prisma";
import {
  toSafeUserSummary,
  type SafeUserSummary,
} from "@/lib/userProfile";

export const AUDIT_ACTIONS = [
  "ROLE_CHANGE",
  "USER_SUSPEND",
  "USER_UNSUSPEND",
  "USER_BAN",
  "USER_UNBAN",
  "PUBLIC_LINK_APPROVE",
  "PUBLIC_LINK_REJECT",
  "RESOURCE_REQUEST_FULFILL",
  "RESOURCE_REQUEST_DECLINE",
  "RESOURCE_REQUEST_REOPEN",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export function isAuditAction(value: string): value is AuditAction {
  return (AUDIT_ACTIONS as readonly string[]).includes(value);
}

export interface AuditLogView {
  id: string;
  action: string;
  createdAt: string;
  details: Record<string, unknown> | null;
  admin: SafeUserSummary;
  target: SafeUserSummary | null;
}

const safeAdminFallback: SafeUserSummary = {
  displayName: "Unknown admin",
  profileImageUrl: null,
};

interface CreateAuditLogParams {
  action: AuditAction;
  performedBy: string; // Admin user ID
  targetUser?: string | null; // User being affected
  details?: Record<string, unknown> | null;
}

/**
 * Create an immutable audit log entry for administrative actions
 * Used to track role changes, suspensions, bans, and other admin activities
 */
export async function createAuditLog({
  action,
  performedBy,
  targetUser = null,
  details = null,
}: CreateAuditLogParams) {
  try {
    const data = {
      action,
      performedBy,
      targetUser,
      ...(details !== null ? { details: details as object } : {}),
    };
    const auditLog = await prisma.auditLog.create({
      data,
      select: {
        id: true,
        action: true,
        createdAt: true,
        details: true,
        admin: {
          select: {
            displayName: true,
            profileImageUrl: true,
          },
        },
        target: {
          select: {
            displayName: true,
            profileImageUrl: true,
          },
        },
      },
    });

    return {
      id: auditLog.id,
      action: auditLog.action,
      createdAt: auditLog.createdAt.toISOString(),
      details: (auditLog.details ?? null) as Record<string, unknown> | null,
      admin:
        toSafeUserSummary(auditLog.admin, "Unknown admin") ??
        safeAdminFallback,
      target: toSafeUserSummary(auditLog.target, "Unknown user"),
    } satisfies AuditLogView;
  } catch (error) {
    console.error("Failed to create audit log:", error);
    throw error;
  }
}

/**
 * Fetch audit logs with pagination and filtering.
 * Responses are shaped to safe public user summaries: never includes emails,
 * Stack IDs, or internal Prisma user IDs.
 */
export async function getAuditLogs({
  page = 1,
  limit = 20,
  action,
  search,
  userId,
  performedBy,
}: {
  page?: number;
  limit?: number;
  action?: string;
  /** Match either the acting admin or the target user by display name. */
  search?: string;
  userId?: string;
  performedBy?: string;
} = {}) {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const skip = (safePage - 1) * safeLimit;

  const where: Prisma.AuditLogWhereInput = {};
  if (action && isAuditAction(action)) where.action = action;
  if (userId) where.targetUser = userId;
  if (performedBy) where.performedBy = performedBy;
  if (search) {
    where.OR = [
      {
        admin: {
          is: { displayName: { contains: search, mode: "insensitive" } },
        },
      },
      {
        target: {
          is: { displayName: { contains: search, mode: "insensitive" } },
        },
      },
    ];
  }

  const [rawLogs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      select: {
        id: true,
        action: true,
        createdAt: true,
        details: true,
        admin: {
          select: {
            displayName: true,
            profileImageUrl: true,
          },
        },
        target: {
          select: {
            displayName: true,
            profileImageUrl: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: safeLimit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  const logs: AuditLogView[] = rawLogs.map((log) => ({
    id: log.id,
    action: log.action,
    createdAt: log.createdAt.toISOString(),
    details: (log.details ?? null) as Record<string, unknown> | null,
    admin:
      toSafeUserSummary(log.admin, "Unknown admin") ?? safeAdminFallback,
    target: toSafeUserSummary(log.target, "Unknown user"),
  }));

  return {
    logs,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}
