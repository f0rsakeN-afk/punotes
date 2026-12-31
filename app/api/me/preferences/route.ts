import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ensureUserExists, getSessionIdentity } from "@/lib/auth";
import { invalidateUserCache } from "@/lib/cache";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { preferencesSchema } from "@/schema/preferencesSchema";
import prisma from "@/lib/prisma";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function PATCH(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.strict(req);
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
    if (!session) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401, headers: NO_STORE }
      );
    }
    if (session.blocked) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.FORBIDDEN },
        { status: 403, headers: NO_STORE }
      );
    }

    const bodyResult = await readLimitedJson(req, 8 * 1024);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = preferencesSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid preferences" },
        { status: 400, headers: NO_STORE }
      );
    }

    const user = await ensureUserExists();
    if (!user) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401, headers: NO_STORE }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        preferredBranch: parsed.data.branch,
        preferredSemester: parsed.data.semester,
      },
      select: {
        preferredBranch: true,
        preferredSemester: true,
      },
    });

    // Drop the Redis user cache so `/api/me` and server components observe the
    // new preference immediately, then refresh the personalized home route.
    await invalidateUserCache(user.stackID);
    try {
      revalidatePath("/");
    } catch (error) {
      console.error("Failed to revalidate home after preference update:", error);
    }

    return NextResponse.json(
      {
        preferences: {
          branch: updated.preferredBranch,
          semester: updated.preferredSemester,
        },
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Error updating study preferences:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE }
    );
  }
}
