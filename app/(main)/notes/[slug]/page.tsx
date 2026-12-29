import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getReadme } from "@/lib/readme";
import ReadmeClient from "./readme-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const readme = await prisma.readme.findUnique({
    where: { slug },
    select: { title: true, branch: true, semester: true },
  });

  if (!readme) {
    return {
      title: "Note Not Found",
      description: "The requested study note could not be found.",
    };
  }

  const branch = readme.branch?.trim();
  const semester = readme.semester?.trim();
  const descriptor = [
    branch,
    semester ? `Semester ${semester}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return {
    title: readme.title,
    description: descriptor
      ? `Study notes for ${readme.title}, ${descriptor}. Free Purbanchal University academic resources.`
      : `Study notes for ${readme.title}. Free Purbanchal University academic resources.`,
    keywords: [
      readme.title,
      ...(branch ? [`${branch} Notes`] : []),
      ...(semester ? [`Semester ${semester}`] : []),
      "Purbanchal University",
      "PU Notes",
      "Engineering Notes Nepal",
    ],
    alternates: { canonical: `/notes/${slug}` },
    openGraph: {
      title: readme.title,
      description: descriptor
        ? `${descriptor}, ${readme.title}. Free study notes.`
        : `${readme.title}. Free study notes.`,
      url: `https://punotes.vercel.app/notes/${slug}`,
      type: "article",
      siteName: "PuNotes",
    },
    twitter: {
      card: "summary",
      title: readme.title,
      description: descriptor
        ? `Free study notes for ${descriptor}.`
        : `Free study notes for ${readme.title}.`,
    },
    robots: { index: true, follow: true },
  };
}

export default async function ReadmePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { readme, error } = await getReadme(slug);

  return <ReadmeClient readme={readme} loadError={error} />;
}
