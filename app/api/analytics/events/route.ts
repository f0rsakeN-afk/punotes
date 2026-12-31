import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { CLIENT_USAGE_EVENT_TYPES } from "@/lib/usageEvents";

const NO_STORE = { "Cache-Control": "private, no-store" };

const usageEventSchema = z
  .object({
    type: z.enum(CLIENT_USAGE_EVENT_TYPES, {
      error: "Invalid event type",
    }),
    resourceType: z.enum(["NOTES", "SYLLABUS", "PYQ"], {
      error: "Invalid resource type",
    }),
    resourceId: z
      .string()
      .trim()
      .min(1, "Invalid resource")
      .max(100, "Invalid resource")
      .regex(/^[A-Za-z0-9_-]+$/, "Invalid resource"),
  })
  .strict();

export async function POST(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.events(req);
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
    if (session?.blocked) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.FORBIDDEN },
        { status: 403, headers: NO_STORE }
      );
    }

    const bodyResult = await readLimitedJson(req, 4 * 1024);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = usageEventSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid event" },
        { status: 400, headers: NO_STORE }
      );
    }

    const { type, resourceType, resourceId } = parsed.data;

    // Never trust client-supplied branch/semester metadata: resolve the real
    // resource first and derive its classification from the database.
    let resource: { branch: string; semester: string } | null = null;
    if (resourceType === "NOTES") {
      resource = await prisma.notes.findUnique({
        where: { id: resourceId },
        select: { branch: true, semester: true },
      });
    } else if (resourceType === "SYLLABUS") {
      resource = await prisma.syllabus.findUnique({
        where: { id: resourceId },
        select: { branch: true, semester: true },
      });
    } else {
      resource = await prisma.pYQ.findUnique({
        where: { id: resourceId },
        select: { branch: true, semester: true },
      });
    }

    if (!resource) {
      return NextResponse.json(
        { error: "Resource not found" },
        { status: 404, headers: NO_STORE }
      );
    }

    await prisma.usageEvent.create({
      data: {
        type,
        resourceType,
        resourceId,
        branch: resource.branch,
        semester: resource.semester,
        userId: session?.dbUser?.id ?? null,
      },
    });

    return NextResponse.json(
      { ok: true },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Error recording usage event:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE }
    );
  }
}
