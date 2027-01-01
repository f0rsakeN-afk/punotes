import type { Metadata } from "next";

import {
  MAIN_SITE_URL,
  ORGANIZATION_ID,
  PERSON_ALTERNATE_NAME,
  PERSON_AVATAR_URL,
  PERSON_GITHUB_URL,
  PERSON_ID,
  PERSON_NAME,
  REPOSITORY_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  WEBSITE_ID,
} from "@/lib/site";

export interface SeoBreadcrumb {
  name: string;
  path: string;
}

const GOOGLEBOT_ROBOTS = {
  index: true,
  follow: true,
  "max-video-preview": -1,
  "max-image-preview": "large",
  "max-snippet": -1,
} as const;

/**
 * Shared robots directives keep Googlebot preview settings intact. A page-level
 * `robots` object replaces the root layout value in Next.js metadata merging,
 * so every indexable page must include the same Googlebot hints explicitly.
 */
export const INDEXABLE_ROBOTS: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: { ...GOOGLEBOT_ROBOTS },
};

export const NOINDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: true,
  googleBot: { ...GOOGLEBOT_ROBOTS, index: false },
};

export const PRIVATE_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  googleBot: { ...GOOGLEBOT_ROBOTS, index: false, follow: false },
};

export const DEFAULT_OG_IMAGE = {
  url: "/og.webp",
  width: 1672,
  height: 941,
  type: "image/webp",
  alt: "PuNotes – Purbanchal University notes, syllabus and past questions",
} as const;

export const DEFAULT_OG_IMAGES = [DEFAULT_OG_IMAGE];
export const DEFAULT_TWITTER_IMAGES = [DEFAULT_OG_IMAGE.url];

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized === "/" ? SITE_URL : `${SITE_URL}${normalized}`;
}

export function personNode() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: PERSON_NAME,
    alternateName: PERSON_ALTERNATE_NAME,
    url: MAIN_SITE_URL,
    mainEntityOfPage: MAIN_SITE_URL,
    image: PERSON_AVATAR_URL,
    jobTitle: "Computer Engineering Student & Software Developer",
    description:
      "Naresh Rajbanshi is a Computer Engineering student at Purbanchal University, Nepal, and the creator of PuNotes.",
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Purbanchal University",
    },
    sameAs: [MAIN_SITE_URL, PERSON_GITHUB_URL],
    knowsAbout: [
      "Purbanchal University",
      "Computer Engineering",
      "Engineering Notes",
      "Syllabus",
      "Past Year Questions",
      "Nepal Education",
    ],
  };
}

export function organizationNode() {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: "Pu Notes",
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    logo: {
      "@type": "ImageObject",
      "@id": `${SITE_URL}/#logo`,
      url: `${SITE_URL}/logo.webp`,
      contentUrl: `${SITE_URL}/logo.webp`,
    },
    founder: { "@id": PERSON_ID },
    sameAs: [REPOSITORY_URL],
  };
}

export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: ["PuNotes by Naresh Rajbanshi", "PU Notes Nepal"],
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    author: { "@id": PERSON_ID },
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function personJsonLd() {
  return {
    "@context": "https://schema.org",
    ...personNode(),
  };
}

export function siteGraphJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [personNode(), organizationNode(), websiteNode()],
  };
}

export function breadcrumbListJsonLd(items: SeoBreadcrumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function collectionPageJsonLd({
  name,
  description,
  path,
  items,
}: {
  name: string;
  description: string;
  path: string;
  items?: Array<{ name: string; url?: string }>;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${absoluteUrl(path)}#collection`,
    name,
    description,
    url: absoluteUrl(path),
    inLanguage: "en",
    author: { "@id": PERSON_ID },
    publisher: { "@id": ORGANIZATION_ID },
    isPartOf: {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: SITE_NAME,
      url: SITE_URL,
    },
    ...(items && items.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: items.length,
            itemListElement: items.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.name,
              ...(item.url ? { url: item.url } : {}),
            })),
          },
        }
      : {}),
  };
}

export function articleJsonLd({
  headline,
  description,
  path,
  datePublished,
  dateModified = datePublished,
}: {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified?: string;
}) {
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline,
    description,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(DEFAULT_OG_IMAGE.url),
    datePublished,
    dateModified,
    inLanguage: "en",
    author: { "@id": PERSON_ID },
    publisher: { "@id": ORGANIZATION_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}
