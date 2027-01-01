import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ReportsClient from "./reports-client";
import { AdminNav } from "@/components/shared/AdminNav";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Usage Reports | Admin",
  description: "Track platform activity and engagement metrics",
  robots: PRIVATE_ROBOTS,
};

export default async function ReportsPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <>
      <AdminNav className="mb-6" />
      <ReportsClient />
    </>
  );
}
