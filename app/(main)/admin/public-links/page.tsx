import { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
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

  const pendingLinks = await prisma.publicLink.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });

  const reviewedLinks = await prisma.publicLink.findMany({
    where: { status: { in: ["APPROVED", "REJECTED"] } },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  const serializeLink = (link: (typeof pendingLinks)[number]) => ({
    ...link,
    publishedAt: link.publishedAt ? link.publishedAt.toISOString() : null,
    reviewedAt: link.reviewedAt ? link.reviewedAt.toISOString() : null,
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
  });

  const serializedPending = pendingLinks.map(serializeLink);
  const serializedReviewed = reviewedLinks.map(serializeLink);

  return <PublicLinksClient pendingLinks={serializedPending} reviewedLinks={serializedReviewed} />;
}
