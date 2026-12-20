import { QueryProvider } from "@/components/shared/QueryProvider";
import AnalyticsClient from "./analytics-client";

export default function AnalyticsPage() {
  return (
    <QueryProvider>
      <AnalyticsClient />
    </QueryProvider>
  );
}
