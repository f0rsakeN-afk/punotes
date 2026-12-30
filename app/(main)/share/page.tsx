import { Metadata } from "next";
import { QueryProvider } from "@/components/shared/QueryProvider";
import { getAboutStats } from "@/lib/stats";
import ShareClient from "./share-client";

export const metadata: Metadata = {
  title: "Share Resources",
  description: "Share study resources with the PuNotes community by submitting a Google Drive or Docs link",
  keywords: [
    "PuNotes Share",
    "Upload Notes PU",
    "Contribute Study Materials",
    "Share PYQs Purbanchal",
    "Upload Syllabus Nepal",
    "f0rsaken-afk",
  ],
  alternates: { canonical: "/share" },
  openGraph: {
    title: "Share Resources",
    description: "Help the PU community by sharing study materials. Submit a Google Drive or Docs link.",
    url: "https://punotes.vercel.app/share",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Share Resources",
    description: "Help the PU community by sharing study materials.",
  },
  robots: { index: true, follow: true },
};

const branches = [
  "Computer Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Electronics and Communication",
  "BCA",
  "BIT",
];

export default async function SharePage() {
  // Server-render the counters so the form never jumps down when stats arrive.
  const stats = await getAboutStats();

  return (
    <QueryProvider>
      <ShareClient branches={branches} stats={stats} />
    </QueryProvider>
  );
}
