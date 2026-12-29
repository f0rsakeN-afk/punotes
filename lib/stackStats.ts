import "server-only";

interface StackUsersPage {
  items?: unknown[];
  pagination?: { next_cursor?: string | null };
}

const MAX_PAGES = 10;
const PAGE_SIZE = 100;
const REQUEST_TIMEOUT_MS = 4000;
const TOTAL_BUDGET_MS = 8000;

/**
 * Counts Stack Auth anonymous/guest sessions.
 * These are temporary auth sessions with no email and are not stored in
 * Postgres, so they are reported separately from registered users.
 *
 * The Stack users endpoint is cursor-paginated. Counting is bounded to avoid a
 * slow serial crawl holding up page/API rendering; when the bound or time
 * budget is exceeded we return null so the UI can show "unavailable" instead
 * of a silently truncated total.
 */
export async function getStackAnonymousUserCount(): Promise<number | null> {
  const projectId = process.env.NEXT_PUBLIC_STACK_PROJECT_ID;
  const secretKey = process.env.STACK_SECRET_SERVER_KEY;
  if (!projectId || !secretKey) return null;

  const apiBaseUrl = (
    process.env.STACK_API_URL ?? "https://api.stack-auth.com"
  ).replace(/\/$/, "");

  try {
    const startedAt = Date.now();
    let cursor: string | null = null;
    let count = 0;

    for (let page = 0; page < MAX_PAGES; page++) {
      const remaining = TOTAL_BUDGET_MS - (Date.now() - startedAt);
      if (remaining <= 0) {
        console.warn(
          "[stackStats] Timed out counting anonymous users; returning unavailable",
        );
        return null;
      }

      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        include_anonymous: "true",
        only_anonymous: "true",
      });
      if (cursor) params.set("cursor", cursor);

      const response = await fetch(
        `${apiBaseUrl}/api/v1/users?${params.toString()}`,
        {
          headers: {
            "X-Hexclave-Project-Id": projectId,
            "X-Hexclave-Access-Type": "server",
            "X-Hexclave-Secret-Server-Key": secretKey,
            "X-Hexclave-Client-Version": "punotes-stats",
          },
          cache: "no-store",
          signal: AbortSignal.timeout(
            Math.max(1, Math.min(REQUEST_TIMEOUT_MS, remaining)),
          ),
        },
      );

      if (!response.ok) {
        console.error(
          `[stackStats] Failed to count anonymous users (${response.status})`,
        );
        return null;
      }

      const body = (await response.json()) as StackUsersPage;
      count += body.items?.length ?? 0;
      cursor = body.pagination?.next_cursor ?? null;
      if (!cursor) return count;
    }

    console.warn(
      `[stackStats] Anonymous user count exceeded ${MAX_PAGES} pages; returning unavailable`,
    );
    return null;
  } catch (error) {
    console.error(
      "[stackStats] Failed to count anonymous users:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
