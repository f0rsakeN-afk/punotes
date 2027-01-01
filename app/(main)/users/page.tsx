import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionIdentity } from "@/lib/auth";
import { ADMIN_USERS_DEFAULT_PAGE_SIZE } from "@/lib/adminUsers";
import { getUsersDirectory } from "@/lib/adminUsersServer";
import { PageHeader } from "@/components/shared/PageHeader";
import AdminUsersClient from "./admin-users-client";
import { AdminNav } from "@/components/shared/AdminNav";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "All Users",
  description: "Browse registered PuNotes members",
  robots: PRIVATE_ROBOTS,
};

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await getSessionIdentity();

  if (!session) {
    redirect("/handler/sign-in");
  }
  if (session.blocked) {
    redirect("/");
  }

  const isAdmin = session.dbUser?.role === "ADMIN";

  const initial = isAdmin
    ? await getUsersDirectory({
        page: 1,
        limit: ADMIN_USERS_DEFAULT_PAGE_SIZE,
        isAdmin: true,
      })
    : await getUsersDirectory({
        page: 1,
        limit: ADMIN_USERS_DEFAULT_PAGE_SIZE,
        isAdmin: false,
      });

  return (
    <div className="space-y-8">
      {isAdmin ? <AdminNav /> : null}
      <PageHeader
        title="All Users"
        description={
          isAdmin
            ? "Browse registered accounts by display name, role, and status. Emails, internal IDs, and moderation notes are never exposed."
            : "Browse registered PuNotes members. Only safe profile details are shown."
        }
      />
      <AdminUsersClient
        initialUsers={initial.data}
        initialTotal={initial.pagination.total}
        isAdmin={isAdmin}
      />
    </div>
  );
}
