import type { Metadata } from "next";
import { QueryProvider } from "@/components/shared/QueryProvider";
import AnalyticsClient from "./analytics-client";

export const metadata: Metadata = {
  title: "Analytics",
  description: "Track site performance and engagement.",
};

export default function AnalyticsPage() {
  return (
    <QueryProvider>
      <AnalyticsClient />
    </QueryProvider>
  );
}
