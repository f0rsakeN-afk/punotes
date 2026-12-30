import { NextRequest, NextResponse } from "next/server";
import { getSessionIdentity } from "@/lib/auth";
import { parseAdminUsersQuery } from "@/lib/adminUsers";
import { getUsersDirectory } from "@/lib/adminUsersServer";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";

const NO_STORE_HEADERS = { "Cache-Control": "private, no-store" } as const;

/**
 * GET /api/admin/users
 * Signed-in active users: safe display name + avatar directory.
 * Admins: additionally get role, status, and moderation timestamps/filters.
 * Never returns emails, Stack IDs, internal IDs, or moderation notes.
 */
export async function GET(req: NextRequest) {
  try {
    const rateLimit = await rateLimiters.adminUsers(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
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
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }
    if (session.blocked) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.FORBIDDEN },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const isAdmin = session.dbUser?.role === "ADMIN";
    const parsedQuery = parseAdminUsersQuery(new URL(req.url).searchParams);
    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: "Invalid query parameters" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    // Role/status filters expose moderation state, so they are admin-only.
    if (!isAdmin && (parsedQuery.data.role || parsedQuery.data.status)) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.FORBIDDEN },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const result = isAdmin
      ? await getUsersDirectory({ ...parsedQuery.data, isAdmin: true })
      : await getUsersDirectory({ ...parsedQuery.data, isAdmin: false });

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("Error fetching users directory:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
