import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DesignPreviewClient from "./design-preview-client";

export const metadata: Metadata = {
  title: "Design Preview | PuNotes",
  robots: { index: false, follow: false },
};

export default function DesignPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DesignPreviewClient />;
}
