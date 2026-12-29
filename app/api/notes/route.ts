import { NextRequest, NextResponse } from "next/server";
import { notesSchema } from "@/schema/upload";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { rateLimiters } from "@/lib/rateLimit";
import { treeifyError } from "zod";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { invalidateNotesContent } from "@/lib/contentCache";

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
    if (!session) {
      return NextResponse.json(
        { message: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401 },
      );
    }
    if (session.blocked || session.dbUser?.role !== "ADMIN") {
      return NextResponse.json(
        { message: ERROR_MESSAGES.FORBIDDEN },
        { status: 403 },
      );
    }

    const bodyResult = await readLimitedJson(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = notesSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: ERROR_MESSAGES.VALIDATION_ERROR,
          details: treeifyError(parsed.error),
        },
        { status: 400 },
      );
    }

    const saved = await prisma.notes.create({ data: parsed.data });

    await invalidateNotesContent(parsed.data.branch, parsed.data.semester);

    return NextResponse.json(
      {
        message: "Notes uploaded successfully.",
        data: saved,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Notes upload error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 },
    );
  }
}
