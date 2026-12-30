/**
 * Backfill Postgres users from Stack Auth.
 *
 * Stack Auth is the source of truth for sign-ups. Postgres only gets a `User`
 * row lazily (e.g. on chat/feedback writes or the first `/api/me` request), so
 * accounts that signed up but never triggered a write are missing from the
 * site's user count.
 *
 * Usage:
 *   bun --env-file=.env.local scripts/sync-stack-users.ts
 *   bun --env-file=.env.local scripts/sync-stack-users.ts --dry-run
 *
 * Idempotent: only creates rows for Stack users missing from Postgres.
 */
import prisma from "../lib/prisma";
import {
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "../lib/userProfile";

interface StackUser {
  id: string;
  primary_email: string | null;
  display_name: string | null;
  profile_image_url: string | null;
  is_anonymous?: boolean;
  is_restricted?: boolean;
}

interface StackUsersPage {
  items?: StackUser[];
  pagination?: { next_cursor?: string | null };
}

const projectId = process.env.NEXT_PUBLIC_STACK_PROJECT_ID;
const secretKey = process.env.STACK_SECRET_SERVER_KEY;
const apiBaseUrl = (process.env.STACK_API_URL ?? "https://api.stack-auth.com").replace(/\/$/, "");
const dryRun = process.argv.includes("--dry-run");

if (!projectId || !secretKey) {
  console.error(
    "Missing NEXT_PUBLIC_STACK_PROJECT_ID or STACK_SECRET_SERVER_KEY. Run with --env-file=.env.local or export them.",
  );
  process.exit(1);
}

async function fetchStackUsers(): Promise<StackUser[]> {
  const users: StackUser[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < 100; page++) {
    const params = new URLSearchParams({
      limit: "100",
      include_restricted: "true",
    });
    if (cursor) params.set("cursor", cursor);

    const response = await fetch(`${apiBaseUrl}/api/v1/users?${params.toString()}`, {
      headers: {
        "X-Hexclave-Project-Id": projectId!,
        "X-Hexclave-Access-Type": "server",
        "X-Hexclave-Secret-Server-Key": secretKey!,
        "X-Hexclave-Client-Version": "punotes-sync-script",
      },
    });

    const body = (await response.json()) as StackUsersPage & {
      error?: string;
      code?: string;
    };
    if (!response.ok) {
      throw new Error(
        `Stack Auth request failed (${response.status}): ${body.error ?? body.code ?? "unknown error"}`,
      );
    }

    users.push(...(body.items ?? []));
    cursor = body.pagination?.next_cursor ?? null;
    if (!cursor) break;
  }

  return users;
}

async function main() {
  const stackUsers = (await fetchStackUsers()).filter((user) => !user.is_anonymous);
  const withEmail = stackUsers.filter((user) => user.primary_email);
  const missingEmail = stackUsers.length - withEmail.length;

  const existing = await prisma.user.findMany({
    select: { stackID: true, email: true },
  });
  const existingStackIds = new Set(existing.map((user) => user.stackID));
  const existingEmails = new Set(existing.map((user) => user.email.toLowerCase()));

  const toCreate = withEmail.filter((user) => !existingStackIds.has(user.id));
  const emailConflicts = toCreate.filter((user) =>
    existingEmails.has(user.primary_email!.toLowerCase()),
  );
  const creatable = toCreate.filter(
    (user) => !existingEmails.has(user.primary_email!.toLowerCase()),
  );

  console.log(`Stack Auth non-anonymous users: ${stackUsers.length}`);
  console.log(`Postgres users: ${existing.length}`);
  console.log(`Missing in Postgres: ${toCreate.length}`);
  if (missingEmail > 0) console.log(`Skipped (no email): ${missingEmail}`);
  if (emailConflicts.length > 0) {
    console.log(`Skipped (email already belongs to another stackID): ${emailConflicts.length}`);
  }

  if (dryRun) {
    console.log(`Dry run: would create ${creatable.length} user(s).`);
    return;
  }

  if (creatable.length > 0) {
    const result = await prisma.user.createMany({
      data: creatable.map((user) => ({
        stackID: user.id,
        email: user.primary_email!,
        displayName: sanitizeDisplayName(user.display_name),
        profileImageUrl: sanitizeProfileImageUrl(user.profile_image_url),
        role: "USER" as const,
      })),
      skipDuplicates: true,
    });
    console.log(`Created ${result.count} user(s).`);
  } else {
    console.log("Nothing to create.");
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
