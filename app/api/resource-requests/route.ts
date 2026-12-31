import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ensureUserExists, getSessionIdentity } from "@/lib/auth";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { resourceRequestSchema } from "@/schema/resourceRequest";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function POST(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.requests(req);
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

    const bodyResult = await readLimitedJson(req, 8 * 1024);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = resourceRequestSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400, headers: NO_STORE }
      );
    }

    // Requests are public; signed-in requesters are linked to their account
    // without exposing any internal identifiers in the response.
    const currentUser = session ? await ensureUserExists() : null;
    const { branch, semester, type, subject, note } = parsed.data;

    await prisma.$transaction(async (tx) => {
      await tx.resourceRequest.create({
        data: {
          branch,
          semester,
          type,
          subject: subject ?? null,
          note: note ?? null,
          userId: currentUser?.id ?? null,
        },
        select: { id: true },
      });
      await tx.usageEvent.create({
        data: {
          type: "RESOURCE_REQUEST",
          resourceType: type,
          branch,
          semester,
          query: subject ?? null,
          userId: currentUser?.id ?? null,
        },
      });
    });

    return NextResponse.json(
      {
        message: "Request submitted. We'll review it and add it to the library.",
        request: {
          branch,
          semester,
          type,
          subject: subject ?? null,
        },
      },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Error creating resource request:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE }
    );
  }
}
