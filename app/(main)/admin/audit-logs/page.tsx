import { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { getAuditLogs } from "@/lib/audit";
import AuditLogsClient from "./audit-logs-client";
import { AdminNav } from "@/components/shared/AdminNav";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Audit Logs",
  description: "View administrative actions and audit trail",
  robots: PRIVATE_ROBOTS,
};

export const revalidate = 30; // ISR - revalidate every 30 seconds

export default async function AuditLogsPage() {
  // getCurrentUser rejects signed-out, banned, and suspended accounts.
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== "ADMIN") {
    redirect("/");
  }

  // Fetch initial audit logs with safe user summaries (no emails/IDs).
  const { logs, pagination } = await getAuditLogs({ page: 1, limit: 20 });

  return (
    <>
      <AdminNav className="mb-6" />

      {/* Header */}
      <div className="mb-8">
        <PageHeader
          title="Audit Logs"
          description="Track all administrative actions and system changes."
        />
      </div>

      {/* Audit Logs Client */}
      <AuditLogsClient initialLogs={logs} initialTotal={pagination.total} />
    </>
  );
}
