import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import {
  ADMIN_RESOURCE_REQUEST_SELECT,
  RESOURCE_REQUEST_STATUSES,
  serializeAdminResourceRequest,
  serializeAdminResourceRequests,
} from "@/lib/resourceRequests";
import {
  getAdminResourceRequests,
  getDemandSummary,
} from "@/lib/resourceRequestsServer";

const NO_STORE = { "Cache-Control": "private, no-store" };

const listQuerySchema = z.object({
  status: z.enum(RESOURCE_REQUEST_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const updateSchema = z
  .object({
    id: z
      .string()
      .trim()
      .min(1, "Invalid request ID")
      .max(100, "Invalid request ID")
      .regex(/^[A-Za-z0-9_-]+$/, "Invalid request ID"),
    status: z.enum(RESOURCE_REQUEST_STATUSES, {
      error: "Select a valid status",
    }),
    resolutionNote: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim().length === 0
          ? undefined
          : value,
      z
        .string({ error: "Resolution note must be text" })
        .trim()
        .max(500, "Resolution note is too long")
        .refine(
          (value) => !/[<>]|[\u0000-\u001f\u007f]/.test(value),
          "Resolution note contains invalid characters"
        )
        .optional()
    ),
  })
  .strict();

class RequestConflictError extends Error {}

function adminGuard(session: Awaited<ReturnType<typeof getSessionIdentity>>) {
  if (!session) return "unauthorized" as const;
  if (session.blocked || session.dbUser?.role !== "ADMIN" || !session.dbUser) {
    return "forbidden" as const;
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const rateLimit = await rateLimiters.standard(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        {
          status: 429,
          headers: {
            ...NO_STORE,
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(rateLimit.reset),
          },
        }
      );
    }

    const session = await getSessionIdentity();
    const denied = adminGuard(session);
    if (denied === "unauthorized") {
      return NextResponse.json(
        { error: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401, headers: NO_STORE }
      );
    }
    if (denied === "forbidden") {
      return NextResponse.json(
        { error: ERROR_MESSAGES.FORBIDDEN },
        { status: 403, headers: NO_STORE }
      );
    }

    const searchParams = req.nextUrl.searchParams;
    if (searchParams.has("status") || searchParams.has("page")) {
      const parsedQuery = listQuerySchema.safeParse({
        status: searchParams.get("status") ?? undefined,
        page: searchParams.get("page") ?? undefined,
        limit: searchParams.get("limit") ?? undefined,
      });
      if (!parsedQuery.success) {
        return NextResponse.json(
          { error: "Invalid query parameters" },
          { status: 400, headers: NO_STORE }
        );
      }
      const { status, page, limit } = parsedQuery.data;
      const where = status ? { status } : {};
      const skip = (page - 1) * limit;
      const [rows, total] = await Promise.all([
        prisma.resourceRequest.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
          select: ADMIN_RESOURCE_REQUEST_SELECT,
        }),
        prisma.resourceRequest.count({ where }),
      ]);
      return NextResponse.json(
        {
          data: serializeAdminResourceRequests(rows),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
        { status: 200, headers: NO_STORE }
      );
    }

    const [queue, demand] = await Promise.all([
      getAdminResourceRequests(),
      getDemandSummary(),
    ]);
    return NextResponse.json(
      { ...queue, demand },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Error fetching admin resource requests:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.standard(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        {
          status: 429,
          headers: {
            ...NO_STORE,
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(rateLimit.reset),
          },
        }
      );
    }

    const session = await getSessionIdentity();
    const denied = adminGuard(session);
    if (denied === "unauthorized") {
      return NextResponse.json(
        { error: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401, headers: NO_STORE }
      );
    }
    if (denied === "forbidden") {
      return NextResponse.json(
        { error: ERROR_MESSAGES.FORBIDDEN },
        { status: 403, headers: NO_STORE }
      );
    }
    const adminUser = session!.dbUser!;

    const bodyResult = await readLimitedJson(req, 16 * 1024);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = updateSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request update" },
        { status: 400, headers: NO_STORE }
      );
    }
    const { id, status: nextStatus, resolutionNote } = parsed.data;

    const existing = await prisma.resourceRequest.findUnique({
      where: { id },
      select: {
        status: true,
        branch: true,
        semester: true,
        type: true,
        subject: true,
      },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Resource request not found" },
        { status: 404, headers: NO_STORE }
      );
    }

    const previousStatus = existing.status;
    if (previousStatus === nextStatus) {
      return NextResponse.json(
        { error: `Request is already ${nextStatus.toLowerCase()}` },
        { status: 409, headers: NO_STORE }
      );
    }
    if (
      previousStatus !== "OPEN" &&
      nextStatus !== "OPEN"
    ) {
      return NextResponse.json(
        { error: "Reopen the request before changing its resolution" },
        { status: 409, headers: NO_STORE }
      );
    }

    const resolvedAt = new Date();
    const action:
      | "RESOURCE_REQUEST_FULFILL"
      | "RESOURCE_REQUEST_DECLINE"
      | "RESOURCE_REQUEST_REOPEN" =
      nextStatus === "OPEN"
        ? "RESOURCE_REQUEST_REOPEN"
        : nextStatus === "FULFILLED"
          ? "RESOURCE_REQUEST_FULFILL"
          : "RESOURCE_REQUEST_DECLINE";

    const data =
      nextStatus === "OPEN"
        ? {
            status: nextStatus,
            resolutionNote: null,
            resolvedBy: null,
            resolvedAt: null,
          }
        : {
            status: nextStatus,
            resolutionNote: resolutionNote ?? null,
            resolvedBy: adminUser.id,
            resolvedAt,
          };

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.resourceRequest.updateMany({
        where: { id, status: previousStatus },
        data,
      });
      if (result.count === 0) {
        throw new RequestConflictError(
          "Request was updated by another admin. Refresh and try again."
        );
      }
      await tx.auditLog.create({
        data: {
          action,
          performedBy: adminUser.id,
          details: {
            branch: existing.branch,
            semester: existing.semester,
            type: existing.type,
            subject: existing.subject,
            previousStatus,
            status: nextStatus,
            ...(nextStatus === "OPEN"
              ? {}
              : { resolutionNote: resolutionNote ?? null }),
          },
        },
      });
      return tx.resourceRequest.findUnique({
        where: { id },
        select: ADMIN_RESOURCE_REQUEST_SELECT,
      });
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Resource request not found" },
        { status: 404, headers: NO_STORE }
      );
    }

    const message =
      nextStatus === "FULFILLED"
        ? "Request marked as fulfilled"
        : nextStatus === "DECLINED"
          ? "Request declined"
          : "Request reopened";

    return NextResponse.json(
      {
        message,
        data: serializeAdminResourceRequest(updated),
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    if (error instanceof RequestConflictError) {
      return NextResponse.json(
        { error: error.message },
        { status: 409, headers: NO_STORE }
      );
    }
    console.error("Error updating resource request:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE }
    );
  }
}
