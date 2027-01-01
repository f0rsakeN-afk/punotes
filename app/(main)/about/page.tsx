import { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { MAX_UPLOAD_SIZE_MB } from "@/lib/uploadLimits";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
  breadcrumbListJsonLd,
  personJsonLd,
} from "@/lib/seo";
import {
  MAIN_SITE_URL,
  ORGANIZATION_ID,
  PERSON_ID,
  PERSON_NAME,
  SITE_URL,
  WEBSITE_ID,
} from "@/lib/site";
import AboutPage from "./about-client";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "About PuNotes & Naresh Rajbanshi",
  description:
    "Learn about PuNotes, the free open-source study platform for Purbanchal University students, created by Naresh Rajbanshi. Meet the maintainer, explore the stack, and read our mission.",
  keywords: [
    "PuNotes About",
    "PuNotes Naresh Rajbanshi",
    "Naresh Rajbanshi",
    "nareshrajbanshi.com.np",
    "Purbanchal University Academic Platform",
    "PU Student Project",
    "Free Education Nepal",
    "Open Source Notes Platform",
    "Engineering Notes Nepal",
    "Academic Resource Sharing Nepal",
    "PuNotes Team",
    "PU Student Initiative",
    "Study Materials Nepal",
    "f0rsakeN-afk",
  ],
  authors: [{ name: PERSON_NAME, url: MAIN_SITE_URL }],
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About PuNotes & Naresh Rajbanshi",
    description:
      "Built by Naresh Rajbanshi and PU students. Our mission is free, accessible study resources for everyone.",
    url: `${SITE_URL}/about`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "About PuNotes & Naresh Rajbanshi",
    description:
      "Free academic resources for Purbanchal University students, created by Naresh Rajbanshi.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
};

export default async function About() {
  const aboutPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${SITE_URL}/about#webpage`,
    url: `${SITE_URL}/about`,
    name: "About PuNotes & Naresh Rajbanshi",
    description:
      "PuNotes is a free open-source study platform for Purbanchal University students, created by Naresh Rajbanshi.",
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": PERSON_ID },
    mainEntity: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
    publisher: { "@id": ORGANIZATION_ID },
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "What is PuNotes?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "PuNotes is a centralized platform for Purbanchal University engineering students to access and share high-quality study materials, notes, and past questions.",
        },
      },
      {
        "@type": "Question",
        name: "How can I contribute?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Head to the Share Resources page to submit notes, syllabus, or past questions. Your contributions go live after admin review and help hundreds of PU students.",
        },
      },
      {
        "@type": "Question",
        name: "Is it free?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, PuNotes is and will always be 100% free for students. Our mission is accessible education for everyone.",
        },
      },
      {
        "@type": "Question",
        name: "What file formats are accepted for uploads?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "We accept PDF and DOCX files only. Please convert your files to PDF or DOCX format before uploading. Images should be converted to PDF first.",
        },
      },
      {
        "@type": "Question",
        name: "What is the maximum file size for uploads?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `For direct file uploads, the maximum size is ${MAX_UPLOAD_SIZE_MB}MB. For Google Drive or Google Docs links, you can share files up to 100MB.`,
        },
      },
      {
        "@type": "Question",
        name: "How long does it take for my submission to be approved?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Submissions typically take 24–48 hours for review. Our admin team reviews all contributions to ensure quality.",
        },
      },
      {
        "@type": "Question",
        name: "Can I ask for a resource that isn't on the site?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Use the Requests page to ask for notes, syllabus, or past questions by branch and semester. Admins review requests and publish resources when they become available.",
        },
      },
    ],
  };

  return (
    <>
      <JsonLd
        data={[
          personJsonLd(),
          aboutPageJsonLd,
          breadcrumbListJsonLd([
            { name: "Home", path: "/" },
            { name: "About", path: "/about" },
          ]),
          faqJsonLd,
        ]}
      />
      <AboutPage />
    </>
  );
}
