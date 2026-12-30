-- Add the public-link review actions to the existing AuditAction enum.
-- The conditional keeps this safe for databases where the baseline created
-- the audit action column as text instead of an enum.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'AuditAction'
      AND n.nspname = current_schema()
  ) THEN
    EXECUTE 'ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS ''PUBLIC_LINK_APPROVE''';
    EXECUTE 'ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS ''PUBLIC_LINK_REJECT''';
  END IF;
END
$$;
