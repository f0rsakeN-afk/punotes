import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DesignPreviewClient from "./design-preview-client";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Design Preview",
  robots: PRIVATE_ROBOTS,
};

export default function DesignPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DesignPreviewClient />;
}
