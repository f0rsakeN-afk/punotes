"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Clock,
  Eye,
  FileText,
  Ghost,
  ScrollText,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import type { AnalyticsData } from "./analytics-charts";

// Reserve the same 2-column chart grid as the loaded charts so swapping in
// Recharts never shifts the cards below.
function AnalyticsChartsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Skeleton className="col-span-full h-[360px] rounded-xl lg:col-span-2" />
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-[360px] rounded-xl" />
      ))}
    </div>
  );
}

// Recharts is heavy (~100KB+) - load it only when charts scroll into view.
const AnalyticsCharts = dynamic(
  () => import("./analytics-charts").then((mod) => mod.AnalyticsCharts),
  {
    ssr: false,
    loading: () => <AnalyticsChartsSkeleton />,
  }
);

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendValue,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: "up" | "down";
  trendValue?: string;
}) {
  return (
    <Card className="h-full py-0 max-[339px]:min-h-[122px]">
      <CardContent className="flex h-full flex-col gap-3 p-4 sm:p-5">
        <div className="flex min-h-8 items-center gap-2 sm:gap-2.5 lg:min-h-0">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary sm:size-9">
            <Icon className="size-4" strokeWidth={1.75} />
          </span>
          <p className="text-xs leading-4 text-muted-foreground">{title}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="font-heading text-2xl leading-none font-semibold tracking-tight tabular-nums text-foreground sm:text-[1.75rem]">
            {value}
          </p>
          {trend && trendValue ? (
            <div
              className={`flex shrink-0 items-center gap-1 text-xs font-medium whitespace-nowrap ${
                trend === "up"
                  ? "text-success"
                  : "text-destructive"
              }`}
            >
              {trend === "up" ? (
                <TrendingUp className="size-3" />
              ) : (
                <TrendingDown className="size-3" />
              )}
              {trendValue}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function StatCardSkeleton() {
  return (
    <Card className="h-full py-0 max-[339px]:min-h-[122px]">
      <CardContent className="flex h-full flex-col gap-3 p-4 sm:p-5">
        <div className="flex min-h-8 items-center gap-2 sm:gap-2.5 lg:min-h-0">
          <Skeleton className="size-8 shrink-0 rounded-lg sm:size-9" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-6 w-16 sm:h-7" />
      </CardContent>
    </Card>
  );
}

export default function AnalyticsClient() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const res = await fetch("/api/analytics/stats");
      if (!res.ok) throw new Error("Failed to load analytics");
      return (await res.json()) as AnalyticsData;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  if (isLoading) {
    return (
      <div className="space-y-8">
        <PageHeader title="Analytics" description="Track site performance and engagement." />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>

        <AnalyticsChartsSkeleton />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-8">
        <PageHeader title="Analytics" description="Track site performance and engagement." />
        <EmptyState
          icon={<Eye className="size-6" />}
          title="Analytics unavailable"
          description="No data available yet, analytics will appear once visits are tracked."
        />
      </div>
    );
  }

  const isEmpty =
    data.overview.totalVisits === 0 &&
    data.content.totalNotes === 0 &&
    data.content.totalSyllabus === 0 &&
    data.content.totalPYQ === 0;

  if (isEmpty) {
    return (
      <div className="space-y-8">
        <PageHeader title="Analytics" description="Track site performance and engagement." />
        <EmptyState
          icon={<Eye className="size-6" />}
          title="No analytics data yet"
          description="Once students start visiting and interacting, your engagement metrics will appear here."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Analytics" description="Track site performance and engagement." />

      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          title="Total Views"
          value={data.overview.totalVisits.toLocaleString()}
          icon={Eye}
        />
        <StatCard
          title="7-Day Views"
          value={data.overview.visits7Days.toLocaleString()}
          icon={Clock}
          trend={data.overview.growth7Days >= 0 ? "up" : "down"}
          trendValue={`${data.overview.growth7Days >= 0 ? "+" : ""}${data.overview.growth7Days}%`}
        />
        <StatCard
          title="Unique Visitors (7d)"
          value={data.overview.uniqueVisitors7Days.toLocaleString()}
          icon={Users}
        />
        <StatCard
          title="Registered Users"
          value={data.content.totalUsers.toLocaleString()}
          icon={Users}
        />
        <StatCard
          title="Anonymous Users"
          value={
            data.content.anonymousUsers != null
              ? data.content.anonymousUsers.toLocaleString()
              : "—"
          }
          icon={Ghost}
        />
      </div>

      {/* Content Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Notes"
          value={data.content.totalNotes.toLocaleString()}
          icon={FileText}
        />
        <StatCard
          title="Syllabus"
          value={data.content.totalSyllabus.toLocaleString()}
          icon={BookOpen}
        />
        <StatCard
          title="Past Questions"
          value={data.content.totalPYQ.toLocaleString()}
          icon={ScrollText}
        />
        <StatCard
          title="Pending Submissions"
          value={data.content.pendingSubmissions.toLocaleString()}
          icon={Clock}
        />
      </div>

      {/* Charts - heavy recharts bundle loads on demand */}
      <AnalyticsCharts data={data} />
    </div>
  );
}
