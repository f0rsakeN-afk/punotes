import { Metadata } from "next";
import { getSessionIdentity } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { PUBLIC_SUBMISSION_SELECT } from "@/lib/publicLinks";
import { PRIVATE_ROBOTS } from "@/lib/seo";
import SubmissionsClient from "./submissions-client";

export const metadata: Metadata = {
  title: "My Submissions",
  description: "Track your submitted Google Drive and Docs links and their status",
  robots: PRIVATE_ROBOTS,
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
    select: PUBLIC_SUBMISSION_SELECT,
  });

  const serialized = submissions.map((s) => ({
    id: s.id,
    url: s.url,
    title: s.title,
    branch: s.branch,
    semester: s.semester,
    type: s.type,
    status: s.status,
    description: s.description,
    adminNotes: s.adminNotes,
    createdAt: s.createdAt.toISOString(),
  }));

  return <SubmissionsClient initialData={serialized} />;
}