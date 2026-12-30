import { Metadata } from "next";
import { getSessionIdentity } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import SubmissionsClient from "./submissions-client";

export const metadata: Metadata = {
  title: "My Submissions",
  description: "Track your submitted Google Drive and Docs links and their status",
};

export default async function SubmissionsPage() {
  const session = await getSessionIdentity();

  if (!session) {
    redirect("/handler/sign-in");
  }
  if (session.blocked) {
    redirect("/");
  }
  const userId = session.stackUser.id;

  const submissions = await prisma.publicLink.findMany({
    where: {
      submittedBy: userId,
    },
    orderBy: { createdAt: "desc" },
  });

  const serialized = submissions.map((s) => ({
    ...s,
    publishedAt: s.publishedAt ? s.publishedAt.toISOString() : null,
    reviewedAt: s.reviewedAt ? s.reviewedAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  }));

  return <SubmissionsClient initialData={serialized} />;
}