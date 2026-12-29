-- Enable trigram similarity search support.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Public link review metadata and publishing fields.
ALTER TABLE "PublicLink"
  ADD COLUMN "year" TEXT,
  ADD COLUMN "fileSize" TEXT,
  ADD COLUMN "publishedId" TEXT,
  ADD COLUMN "publishedAt" TIMESTAMP(3),
  ADD COLUMN "reviewedBy" TEXT,
  ADD COLUMN "reviewedAt" TIMESTAMP(3);

-- Composite indexes for listing/filtering hot paths.
CREATE INDEX "Syllabus_branch_semester_createdAt_idx" ON "Syllabus"("branch", "semester", "createdAt");
CREATE INDEX "PYQ_branch_semester_createdAt_idx" ON "PYQ"("branch", "semester", "createdAt");
CREATE INDEX "Notes_branch_semester_createdAt_idx" ON "Notes"("branch", "semester", "createdAt");
CREATE INDEX "PublicLink_status_createdAt_idx" ON "PublicLink"("status", "createdAt");
CREATE INDEX "PublicLink_submittedBy_createdAt_idx" ON "PublicLink"("submittedBy", "createdAt");
CREATE INDEX "PublicLink_reviewedBy_idx" ON "PublicLink"("reviewedBy");
CREATE INDEX "AuditLog_createdAt_action_idx" ON "AuditLog"("createdAt", "action");
CREATE INDEX "Favorite_userId_createdAt_idx" ON "Favorite"("userId", "createdAt");
CREATE INDEX "Collection_userId_createdAt_idx" ON "Collection"("userId", "createdAt");

-- Trigram GIN indexes for accelerated case-insensitive search.
CREATE INDEX "Notes_name_trgm_idx" ON "Notes" USING GIN ("name" gin_trgm_ops);
CREATE INDEX "Notes_subject_trgm_idx" ON "Notes" USING GIN ("subject" gin_trgm_ops);
CREATE INDEX "Notes_branch_trgm_idx" ON "Notes" USING GIN ("branch" gin_trgm_ops);
CREATE INDEX "Syllabus_branch_trgm_idx" ON "Syllabus" USING GIN ("branch" gin_trgm_ops);
CREATE INDEX "Syllabus_semester_trgm_idx" ON "Syllabus" USING GIN ("semester" gin_trgm_ops);
CREATE INDEX "PYQ_branch_trgm_idx" ON "PYQ" USING GIN ("branch" gin_trgm_ops);
CREATE INDEX "PYQ_semester_trgm_idx" ON "PYQ" USING GIN ("semester" gin_trgm_ops);
CREATE INDEX "PYQ_year_trgm_idx" ON "PYQ" USING GIN ("year" gin_trgm_ops);
CREATE INDEX "Readme_title_trgm_idx" ON "Readme" USING GIN ("title" gin_trgm_ops);
