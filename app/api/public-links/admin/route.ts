import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { z } from "zod";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { notesSchema, pyqSchema, syllabusSchema } from "@/schema/upload";
import { verifyResourceUrl } from "@/lib/googleLinkVerification";
import {
  invalidateNotesContent,
  invalidatePublicLinkReviewCaches,
  invalidatePyqContent,
  invalidateSyllabusContent,
} from "@/lib/contentCache";
import {
  ADMIN_PUBLIC_LINK_SELECT,
  serializeAdminPublicLink,
  serializeAdminPublicLinks,
} from "@/lib/publicLinks";

const reviewSchema = z.object({
  id: z.string().cuid("Invalid ID"),
  status: z.enum(["APPROVED", "REJECTED"]),
  adminNotes: z
    .string()
    .max(500)
    .optional()
    .refine((v) => !v || !/[<>]/.test(v), "Invalid adminNotes"),
});

const listQuerySchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

class ReviewConflictError extends Error {}

export async function GET(req: NextRequest) {
  try {
    const rateLimit = await rateLimiters.standard(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.blocked || session.dbUser?.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const parsedQuery = listQuerySchema.safeParse({
      status: searchParams.get("status") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    if (!parsedQuery.success) {
      return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
    }
    const { status, page, limit } = parsedQuery.data;
    const skip = (page - 1) * limit;

    const where = status ? { status } : {};
    const [links, total] = await Promise.all([
      prisma.publicLink.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: ADMIN_PUBLIC_LINK_SELECT,
      }),
      prisma.publicLink.count({ where }),
    ]);
    const safeLinks = await serializeAdminPublicLinks(links);

    return NextResponse.json(
      {
        data: safeLinks,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Error fetching admin public links:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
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
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json({ error: ERROR_MESSAGES.AUTH_REQUIRED }, { status: 401 });
    }
    if (session.blocked || session.dbUser?.role !== "ADMIN") {
      return NextResponse.json({ error: ERROR_MESSAGES.FORBIDDEN }, { status: 403 });
    }
    const adminUser = session.dbUser;
    if (!adminUser) {
      return NextResponse.json({ error: ERROR_MESSAGES.FORBIDDEN }, { status: 403 });
    }

    const bodyResult = await readLimitedJson(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = reviewSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const { id, status, adminNotes } = parsed.data;

    const existing = await prisma.publicLink.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Link not found" }, { status: 404 });
    }
    if (existing.status !== "PENDING") {
      return NextResponse.json(
        { error: `Link has already been ${existing.status.toLowerCase()}` },
        { status: 409 }
      );
    }

    const reviewedAt = new Date();
    let publishedId: string | null = null;

    if (status === "APPROVED") {
      const verification = await verifyResourceUrl(existing.url);
      if (!verification.ok) {
        return NextResponse.json(
          { error: `Cannot approve: ${verification.message}` },
          { status: verification.status }
        );
      }

      const fileSize = existing.fileSize?.trim() || "Unknown";
      const subject = existing.subject?.trim() || existing.title;

      if (existing.type === "NOTES") {
        const validated = notesSchema.safeParse({
          name: existing.title,
          subject,
          branch: existing.branch,
          semester: existing.semester,
          fileSize,
          url: existing.url,
        });
        if (!validated.success) {
          return NextResponse.json(
            { error: `Cannot approve: ${validated.error.issues[0].message}` },
            { status: 400 }
          );
        }

        publishedId = await prisma.$transaction(async (tx) => {
          const created = await tx.notes.create({ data: validated.data });
          const updated = await tx.publicLink.updateMany({
            where: { id, status: "PENDING" },
            data: {
              status: "APPROVED",
              adminNotes: adminNotes || null,
              reviewedBy: adminUser.id,
              reviewedAt,
              publishedId: created.id,
              publishedAt: reviewedAt,
            },
          });
          if (updated.count === 0) throw new ReviewConflictError("Link was already reviewed");
          await tx.auditLog.create({
            data: {
              action: "PUBLIC_LINK_APPROVE",
              performedBy: adminUser.id,
              details: {
                publicLinkId: id,
                type: existing.type,
                title: existing.title,
                publishedId: created.id,
              },
            },
          });
          return created.id;
        });
      } else if (existing.type === "SYLLABUS") {
        const validated = syllabusSchema.safeParse({
          branch: existing.branch,
          semester: existing.semester,
          fileSize,
          url: existing.url,
        });
        if (!validated.success) {
          return NextResponse.json(
            { error: `Cannot approve: ${validated.error.issues[0].message}` },
            { status: 400 }
          );
        }

        publishedId = await prisma.$transaction(async (tx) => {
          const created = await tx.syllabus.create({ data: validated.data });
          const updated = await tx.publicLink.updateMany({
            where: { id, status: "PENDING" },
            data: {
              status: "APPROVED",
              adminNotes: adminNotes || null,
              reviewedBy: adminUser.id,
              reviewedAt,
              publishedId: created.id,
              publishedAt: reviewedAt,
            },
          });
          if (updated.count === 0) throw new ReviewConflictError("Link was already reviewed");
          await tx.auditLog.create({
            data: {
              action: "PUBLIC_LINK_APPROVE",
              performedBy: adminUser.id,
              details: {
                publicLinkId: id,
                type: existing.type,
                title: existing.title,
                publishedId: created.id,
              },
            },
          });
          return created.id;
        });
      } else {
        const validated = pyqSchema.safeParse({
          branch: existing.branch,
          semester: existing.semester,
          year: existing.year ?? "",
          fileSize,
          url: existing.url,
        });
        if (!validated.success) {
          return NextResponse.json(
            { error: `Cannot approve: ${validated.error.issues[0].message}` },
            { status: 400 }
          );
        }

        publishedId = await prisma.$transaction(async (tx) => {
          const created = await tx.pYQ.create({ data: validated.data });
          const updated = await tx.publicLink.updateMany({
            where: { id, status: "PENDING" },
            data: {
              status: "APPROVED",
              adminNotes: adminNotes || null,
              reviewedBy: adminUser.id,
              reviewedAt,
              publishedId: created.id,
              publishedAt: reviewedAt,
            },
          });
          if (updated.count === 0) throw new ReviewConflictError("Link was already reviewed");
          await tx.auditLog.create({
            data: {
              action: "PUBLIC_LINK_APPROVE",
              performedBy: adminUser.id,
              details: {
                publicLinkId: id,
                type: existing.type,
                title: existing.title,
                publishedId: created.id,
              },
            },
          });
          return created.id;
        });
      }
    } else {
      await prisma.$transaction(async (tx) => {
        const updated = await tx.publicLink.updateMany({
          where: { id, status: "PENDING" },
          data: {
            status: "REJECTED",
            adminNotes: adminNotes || null,
            reviewedBy: adminUser.id,
            reviewedAt,
          },
        });
        if (updated.count === 0) throw new ReviewConflictError("Link was already reviewed");
        await tx.auditLog.create({
          data: {
            action: "PUBLIC_LINK_REJECT",
            performedBy: adminUser.id,
            details: {
              publicLinkId: id,
              type: existing.type,
              title: existing.title,
              adminNotes: adminNotes || null,
            },
          },
        });
      });
    }

    const link = await prisma.publicLink.findUnique({
      where: { id },
      select: ADMIN_PUBLIC_LINK_SELECT,
    });
    const safeLink = link ? await serializeAdminPublicLink(link) : null;

    // Invalidate caches only after the transaction commits.
    if (status === "APPROVED") {
      if (existing.type === "NOTES") {
        await invalidateNotesContent(existing.branch, existing.semester);
      } else if (existing.type === "PYQ") {
        await invalidatePyqContent();
      } else {
        await invalidateSyllabusContent();
      }
    }
    await invalidatePublicLinkReviewCaches();

    return NextResponse.json({
      message: `Link ${status.toLowerCase()} successfully`,
      data: safeLink,
      publishedId,
    });
  } catch (error) {
    if (error instanceof ReviewConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Error updating public link:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}
