import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ensureUserExists, getSessionIdentity } from "@/lib/auth";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { pageQuerySchema, publicLinkSchema } from "@/schema/publicLink";
import { verifyResourceUrl } from "@/lib/googleLinkVerification";
import { PUBLIC_SUBMISSION_SELECT } from "@/lib/publicLinks";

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
      return NextResponse.json(
        { error: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401 }
      );
    }
    if (session.blocked) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.FORBIDDEN },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const parsedQuery = pageQuerySchema.safeParse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    if (!parsedQuery.success) {
      return NextResponse.json({ error: "Invalid pagination parameters" }, { status: 400 });
    }
    const { page, limit } = parsedQuery.data;
    const skip = (page - 1) * limit;

    const where = { submittedBy: session.stackUser.id };
    const [links, total] = await Promise.all([
      prisma.publicLink.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: PUBLIC_SUBMISSION_SELECT,
      }),
      prisma.publicLink.count({ where }),
    ]);

    return NextResponse.json(
      {
        data: links,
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
    console.error("Error fetching public links:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.strict(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const session = await getSessionIdentity();
    if (session?.blocked) {
      return NextResponse.json({ error: ERROR_MESSAGES.FORBIDDEN }, { status: 403 });
    }

    const bodyResult = await readLimitedJson(req);
    if (!bodyResult.ok) return bodyResult.response;

    const result = publicLinkSchema.safeParse(bodyResult.data);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { url, branch, semester, type, subject, year, fileSize, title, description } = result.data;

    const verification = await verifyResourceUrl(url);
    if (!verification.ok) {
      return NextResponse.json(
        { error: verification.message },
        { status: verification.status }
      );
    }

    if (session && !session.blocked) {
      // Make sure the submitter has a synced profile row so admins can see
      // their display name/avatar instead of contact details.
      await ensureUserExists().catch(() => null);
    }

    const link = await prisma.publicLink.create({
      data: {
        url,
        branch,
        semester,
        type,
        subject: subject || null,
        year: year || null,
        fileSize: fileSize || null,
        title,
        description: description || null,
        submittedBy: session?.stackUser.id || null,
        // Do not persist submitter emails; identity is resolved from the
        // linked User profile (display name + avatar) for admins.
        status: "PENDING",
      },
      select: PUBLIC_SUBMISSION_SELECT,
    });

    return NextResponse.json(
      { message: "Link submitted successfully! It will be reviewed by an admin.", data: link },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating public link:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 }
    );
  }
}
