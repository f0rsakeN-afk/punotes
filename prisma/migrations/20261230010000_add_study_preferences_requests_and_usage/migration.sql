-- Account-backed study preferences ("My Semester").
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "preferredBranch" TEXT,
  ADD COLUMN IF NOT EXISTS "preferredSemester" TEXT;

-- Resource requests and demand tracking enums.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'ResourceRequestStatus'
      AND n.nspname = current_schema()
  ) THEN
    CREATE TYPE "ResourceRequestStatus" AS ENUM ('OPEN', 'FULFILLED', 'DECLINED');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'UsageEventType'
      AND n.nspname = current_schema()
  ) THEN
    CREATE TYPE "UsageEventType" AS ENUM (
      'SHARE_CLICK',
      'COPY_LINK',
      'RESOURCE_PREVIEW',
      'OUTBOUND_OPEN',
      'SEARCH_ZERO_RESULT',
      'RESOURCE_REQUEST'
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "ResourceRequest" (
  "id" TEXT NOT NULL,
  "branch" TEXT NOT NULL,
  "semester" TEXT NOT NULL,
  "type" "PublicLinkType" NOT NULL,
  "subject" TEXT,
  "note" TEXT,
  "status" "ResourceRequestStatus" NOT NULL DEFAULT 'OPEN',
  "resolutionNote" TEXT,
  "userId" TEXT,
  "resolvedBy" TEXT,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ResourceRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "UsageEvent" (
  "id" TEXT NOT NULL,
  "type" "UsageEventType" NOT NULL,
  "resourceType" "PublicLinkType",
  "resourceId" TEXT,
  "branch" TEXT,
  "semester" TEXT,
  "query" TEXT,
  "userId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UsageEvent_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ResourceRequest_userId_fkey'
  ) THEN
    ALTER TABLE "ResourceRequest"
      ADD CONSTRAINT "ResourceRequest_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'UsageEvent_userId_fkey'
  ) THEN
    ALTER TABLE "UsageEvent"
      ADD CONSTRAINT "UsageEvent_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS "ResourceRequest_status_createdAt_idx" ON "ResourceRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ResourceRequest_branch_semester_idx" ON "ResourceRequest"("branch", "semester");
CREATE INDEX IF NOT EXISTS "ResourceRequest_type_idx" ON "ResourceRequest"("type");
CREATE INDEX IF NOT EXISTS "ResourceRequest_subject_idx" ON "ResourceRequest"("subject");
CREATE INDEX IF NOT EXISTS "ResourceRequest_createdAt_idx" ON "ResourceRequest"("createdAt");
CREATE INDEX IF NOT EXISTS "ResourceRequest_userId_idx" ON "ResourceRequest"("userId");

CREATE INDEX IF NOT EXISTS "UsageEvent_type_createdAt_idx" ON "UsageEvent"("type", "createdAt");
CREATE INDEX IF NOT EXISTS "UsageEvent_resourceType_resourceId_idx" ON "UsageEvent"("resourceType", "resourceId");
CREATE INDEX IF NOT EXISTS "UsageEvent_branch_semester_idx" ON "UsageEvent"("branch", "semester");
CREATE INDEX IF NOT EXISTS "UsageEvent_createdAt_idx" ON "UsageEvent"("createdAt");
CREATE INDEX IF NOT EXISTS "UsageEvent_userId_idx" ON "UsageEvent"("userId");

-- Add the new resource-request audit actions to the existing enum.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'AuditAction'
      AND n.nspname = current_schema()
  ) THEN
    EXECUTE 'ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS ''RESOURCE_REQUEST_FULFILL''';
    EXECUTE 'ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS ''RESOURCE_REQUEST_DECLINE''';
    EXECUTE 'ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS ''RESOURCE_REQUEST_REOPEN''';
  END IF;
END
$$;
