import type { Metadata } from "next";
import { PRIVATE_ROBOTS } from "@/lib/seo";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  getAdminResourceRequests,
  getDemandSummary,
} from "@/lib/resourceRequestsServer";
import AdminRequestsClient from "./admin-requests-client";
import { AdminNav } from "@/components/shared/AdminNav";

export const metadata: Metadata = {
  title: "Resource Requests | Admin",
  description: "Review resource requests and demand insights",
  robots: PRIVATE_ROBOTS,
};

export default async function AdminRequestsPage() {
  const userData = await getCurrentUser();
  if (!userData || userData.role !== "ADMIN") {
    redirect("/");
  }

  const [queue, demand] = await Promise.all([
    getAdminResourceRequests(),
    getDemandSummary(),
  ]);

  return (
    <>
      <AdminNav className="mb-6" />
      <AdminRequestsClient
      initialOpen={queue.open}
      initialResolved={queue.resolved}
        initialDemand={demand}
      />
    </>
  );
}
