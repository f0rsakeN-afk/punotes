import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getReadme } from "@/lib/readme";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
  NOINDEX_ROBOTS,
  absoluteUrl,
  articleJsonLd,
  breadcrumbListJsonLd,
} from "@/lib/seo";
import { MAIN_SITE_URL } from "@/lib/site";
import ReadmeClient from "./readme-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const readme = await prisma.readme.findUnique({
    where: { slug },
    select: {
      title: true,
      branch: true,
      semester: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!readme) {
    return {
      title: "Note Not Found",
      description: "The requested study note could not be found.",
      robots: NOINDEX_ROBOTS,
    };
  }

  const branch = readme.branch?.trim();
  const semester = readme.semester?.trim();
  const path = `/notes/${encodeURIComponent(slug)}`;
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
    authors: [{ name: "Naresh Rajbanshi", url: MAIN_SITE_URL }],
    alternates: { canonical: path },
    openGraph: {
      title: readme.title,
      description: descriptor
        ? `${descriptor}, ${readme.title}. Free study notes.`
        : `${readme.title}. Free study notes.`,
      url: absoluteUrl(path),
      type: "article",
      siteName: "PuNotes",
      locale: "en_US",
      publishedTime: readme.createdAt.toISOString(),
      modifiedTime: readme.updatedAt.toISOString(),
      authors: [MAIN_SITE_URL],
      images: DEFAULT_OG_IMAGES,
    },
    twitter: {
      card: "summary_large_image",
      title: readme.title,
      description: descriptor
        ? `Free study notes for ${descriptor}.`
        : `Free study notes for ${readme.title}.`,
      images: DEFAULT_TWITTER_IMAGES,
    },
    robots: INDEXABLE_ROBOTS,
  };
}

export default async function ReadmePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { readme, error } = await getReadme(slug);
  const path = `/notes/${encodeURIComponent(slug)}`;

  return (
    <>
      {readme ? (
        <JsonLd
          data={[
            breadcrumbListJsonLd([
              { name: "Home", path: "/" },
              { name: "Notes", path: "/pdfs" },
              { name: readme.title, path },
            ]),
            articleJsonLd({
              headline: readme.title,
              description: [
                readme.branch,
                readme.semester ? `Semester ${readme.semester}` : null,
              ]
                .filter(Boolean)
                .join(", ")
                ? `Study notes for ${readme.title}, ${[
                    readme.branch,
                    readme.semester ? `Semester ${readme.semester}` : null,
                  ]
                    .filter(Boolean)
                    .join(", ")}.`
                : `Study notes for ${readme.title}.`,
              path,
              datePublished: readme.createdAt,
              dateModified: readme.updatedAt,
            }),
          ]}
        />
      ) : null}
      <ReadmeClient readme={readme} loadError={error} />
    </>
  );
}
