import { NextRequest, NextResponse } from "next/server";
import { getSessionIdentity } from "@/lib/auth";
import { getAuditLogs, isAuditAction } from "@/lib/audit";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";

/**
 * GET /api/audit-logs
 * Fetch audit logs with pagination and filtering
 * Auth: Admin only
 */
export async function GET(request: NextRequest) {
  try {
    const rateLimit = await rateLimiters.audit(request);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": String(rateLimit.remaining),
            "X-RateLimit-Reset": String(rateLimit.reset),
          },
        }
      );
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }

    if (session.blocked || session.dbUser?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden. Admin access required." },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "20", 10) || 20)
    );
    const rawAction = searchParams.get("action") || undefined;
    if (rawAction && !isAuditAction(rawAction)) {
      return NextResponse.json({ error: "Invalid action filter" }, { status: 400 });
    }
    const search = searchParams.get("search")?.trim().slice(0, 100) || undefined;
    const userId = searchParams.get("userId")?.slice(0, 100) || undefined;
    const performedBy = searchParams.get("performedBy")?.slice(0, 100) || undefined;

    const result = await getAuditLogs({
      page,
      limit,
      action: rawAction,
      search,
      userId,
      performedBy,
    });

    const response = NextResponse.json(result);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Error fetching audit logs:", sanitizeError(error));
    return NextResponse.json(
      { error: "Failed to fetch audit logs" },
      { status: 500 }
    );
  }
}
