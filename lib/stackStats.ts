import "server-only";

interface StackUsersPage {
  items?: unknown[];
  pagination?: { next_cursor?: string | null };
}

/**
 * Counts Stack Auth anonymous/guest sessions.
 * These are temporary auth sessions with no email and are not stored in
 * Postgres, so they are reported separately from registered users.
 */
export async function getStackAnonymousUserCount(): Promise<number | null> {
  const projectId = process.env.NEXT_PUBLIC_STACK_PROJECT_ID;
  const secretKey = process.env.STACK_SECRET_SERVER_KEY;
  if (!projectId || !secretKey) return null;

  const apiBaseUrl = (
    process.env.STACK_API_URL ?? "https://api.stack-auth.com"
  ).replace(/\/$/, "");

  try {
    let cursor: string | null = null;
    let count = 0;

    for (let page = 0; page < 100; page++) {
      const params = new URLSearchParams({
        limit: "100",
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
          signal: AbortSignal.timeout(5000),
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

    return count;
  } catch (error) {
    console.error(
      "[stackStats] Failed to count anonymous users:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
