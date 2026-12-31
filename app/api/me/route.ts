import { ensureUserExists, getSessionIdentity } from "@/lib/auth";
import { NextResponse } from "next/server";
import { rateLimiters } from "@/lib/rateLimit";
import { ERROR_MESSAGES } from "@/lib/sanitizeError";
import {
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "@/lib/userProfile";
import { studyPreferenceFromUser } from "@/lib/academicOptions";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(req: Request) {
  try {
    const rateLimit = await rateLimiters.me(req);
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

    if (!session || session.blocked) {
      // Signed-out, blocked, and suspended accounts use the same shape so the
      // client can render the signed-out state without console errors.
      return NextResponse.json(
        { user: null },
        { status: 200, headers: NO_STORE }
      );
    }

    const data = await ensureUserExists();

    return NextResponse.json(
      {
        user: {
          displayName:
            sanitizeDisplayName(session.stackUser.displayName) ??
            sanitizeDisplayName(data?.displayName),
          profileImageUrl:
            sanitizeProfileImageUrl(session.stackUser.profileImageUrl) ??
            sanitizeProfileImageUrl(data?.profileImageUrl),
          isAdmin: data?.role === "ADMIN",
          preferences: studyPreferenceFromUser(data),
        },
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    console.error(
      "Error in /api/me:",
      error instanceof Error ? error.message : error
    );
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE }
    );
  }
}
