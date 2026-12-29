import prisma from "./prisma";

export const AUDIT_ACTIONS = [
  "ROLE_CHANGE",
  "USER_SUSPEND",
  "USER_UNSUSPEND",
  "USER_BAN",
  "USER_UNBAN",
  "PUBLIC_LINK_APPROVE",
  "PUBLIC_LINK_REJECT",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export function isAuditAction(value: string): value is AuditAction {
  return (AUDIT_ACTIONS as readonly string[]).includes(value);
}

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
      include: {
        admin: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
        target: {
          select: {
            id: true,
            email: true,
            displayName: true,
          },
        },
      },
    });

    return auditLog;
  } catch (error) {
    console.error("Failed to create audit log:", error);
    throw error;
  }
}

/**
 * Fetch audit logs with pagination and filtering
 */
export async function getAuditLogs({
  page = 1,
  limit = 20,
  action,
  userId,
  performedBy,
}: {
  page?: number;
  limit?: number;
  action?: string;
  userId?: string;
  performedBy?: string;
} = {}) {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const skip = (safePage - 1) * safeLimit;

  const where: {
    action?: AuditAction;
    targetUser?: string;
    performedBy?: string;
  } = {};
  if (action && isAuditAction(action)) where.action = action;
  if (userId) where.targetUser = userId;
  if (performedBy) where.performedBy = performedBy;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        admin: {
          select: {
            id: true,
            email: true,
            displayName: true,
            profileImageUrl: true,
          },
        },
        target: {
          select: {
            id: true,
            email: true,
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
