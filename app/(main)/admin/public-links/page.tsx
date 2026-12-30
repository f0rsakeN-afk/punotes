import { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import {
  ADMIN_PUBLIC_LINK_SELECT,
  serializeAdminPublicLinks,
} from "@/lib/publicLinks";
import PublicLinksClient from "./public-links-client";

export const metadata: Metadata = {
  title: "Public Link Submissions | Admin",
  description: "Review and manage public link submissions",
  robots: { index: false, follow: false },
};

export default async function PublicLinksPage() {
  const userData = await getCurrentUser();

  if (!userData || userData.role !== "ADMIN") {
    redirect("/");
  }

  const [pendingLinks, reviewedLinks] = await Promise.all([
    prisma.publicLink.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      select: ADMIN_PUBLIC_LINK_SELECT,
    }),
    prisma.publicLink.findMany({
      where: { status: { in: ["APPROVED", "REJECTED"] } },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: ADMIN_PUBLIC_LINK_SELECT,
    }),
  ]);

  const [serializedPending, serializedReviewed] = await Promise.all([
    serializeAdminPublicLinks(pendingLinks),
    serializeAdminPublicLinks(reviewedLinks),
  ]);

  return (
    <PublicLinksClient
      pendingLinks={serializedPending}
      reviewedLinks={serializedReviewed}
    />
  );
}
