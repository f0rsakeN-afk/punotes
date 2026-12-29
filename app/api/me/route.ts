import { ensureUserExists, getStackUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import { ERROR_MESSAGES } from "@/lib/sanitizeError";

export async function GET() {
  try {
    const user = await getStackUser();

    if (!user) {
      // Signed-out is a normal state for a public site. Return 200 so the
      // browser console stays clean instead of logging an expected 401 on
      // every page load.
      return NextResponse.json(
        { user: null, data: null },
        { status: 200, headers: { "Cache-Control": "no-store" } },
      );
    }

    const data = await ensureUserExists();

    return NextResponse.json(
      {
        data,
        user: {
          displayName: user.displayName ?? null,
          primaryEmail: user.primaryEmail ?? null,
          profileImageUrl: user.profileImageUrl ?? null,
          isAdmin: data?.role === "ADMIN",
        },
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    console.error("Error in /api/me:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 },
    );
  }
}
