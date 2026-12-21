import type { HomeAnalyticsData } from "@/lib/stats";

export function HomeAnalyticsSection({
  data,
}: {
  data: HomeAnalyticsData | null;
}) {
  if (!data) return null;

  const items = [
    { label: "Total Views", value: data.overview.totalVisits },
    { label: "This Week", value: data.overview.visits7Days },
    { label: "Visitors", value: data.overview.uniqueVisitors7Days },
    { label: "Registered Users", value: data.content.totalUsers },
    { label: "Anonymous Users", value: data.content.anonymousUsers },
  ];

  return (
    <section className="frame-line-top py-10 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-5">
          {items.map((item) => (
            <div key={item.label}>
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 font-heading text-2xl font-semibold tabular-nums text-foreground">
                {item.value != null ? item.value.toLocaleString() : "—"}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
