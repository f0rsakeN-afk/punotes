/**
 * Prune expired usage events and resolved resource requests.
 *
 * Usage:
 *   bun --env-file=.env.local scripts/prune-retention.ts --dry-run
 *   bun --env-file=.env.local scripts/prune-retention.ts
 *
 * The same cleanup runs daily through /api/cron/retention when CRON_SECRET is
 * configured and the app is deployed on Vercel (see vercel.json).
 */
import prisma from "../lib/prisma";
import { pruneExpiredData, RETENTION_POLICY } from "../lib/retention";

const dryRun = process.argv.includes("--dry-run");

async function main() {
  console.log(
    `Retention policy: usage events ${RETENTION_POLICY.usageEventDays} days, resolved requests ${RETENTION_POLICY.resolvedRequestDays} days`
  );
  const result = await pruneExpiredData({ dryRun });
  console.log(
    dryRun
      ? `Dry run: would delete ${result.usageEvents} usage event(s) and ${result.resolvedRequests} resolved request(s).`
      : `Deleted ${result.usageEvents} usage event(s) and ${result.resolvedRequests} resolved request(s).`
  );
  console.log(
    `Cutoffs: usage events before ${result.cutoffs.usageEventsBefore}, resolved requests before ${result.cutoffs.resolvedRequestsBefore}`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
