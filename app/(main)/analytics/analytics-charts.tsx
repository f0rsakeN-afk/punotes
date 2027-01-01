"use client";

// Chart bundle is loaded on demand via next/dynamic so it never blocks the
// initial analytics page render.
import { curveMonotoneX } from "d3-shape";
import {
  Clock,
  FileText,
  LayoutGrid,
  Link2,
  Monitor,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { BarYAxis } from "@/components/charts/bar-y-axis";
import { Grid } from "@/components/charts/grid";
import {
  Legend,
  LegendItem,
  LegendLabel,
  LegendMarker,
  LegendValue,
} from "@/components/charts/legend";
import { Line, LineChart } from "@/components/charts/line-chart";
import { PieCenter } from "@/components/charts/pie-center";
import { PieChart } from "@/components/charts/pie-chart";
import { PieSlice } from "@/components/charts/pie-slice";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { YAxis } from "@/components/charts/y-axis";

export interface AnalyticsData {
  overview: {
    totalVisits: number;
    visits7Days: number;
    visits30Days: number;
    uniqueVisitors7Days: number;
    uniqueVisitors30Days: number;
    activeUsers7Days: number;
    activeUsers30Days: number;
    pagesTracked30Days: number;
    avgViewsPerVisitor30Days: number;
    growth7Days: number;
    growth30Days: number;
  };
  topPages: Array<{ path: string; views: number }>;
  dailyVisits: Array<{
    date: string;
    views: number;
    uniqueVisitors: number;
    activeUsers: number;
    newUsers: number;
  }>;
  trafficSources: Array<{ source: string; views: number }>;
  devices: Array<{ device: string; views: number }>;
  content: {
    totalUsers: number;
    anonymousUsers: number | null;
    totalNotes: number;
    totalSyllabus: number;
    totalPYQ: number;
  };
}

const STATIC_PAGE_LABELS: Record<string, string> = {
  "/": "Home",
  "/pdfs": "Notes",
  "/subjects": "Subjects",
  "/syllabus": "Syllabus",
  "/pyqs": "Past Questions",
  "/favorites": "Favorites",
  "/share": "Share Resources",
  "/requests": "Requests",
  "/feedback": "Feedback",
  "/contribute": "Contribute",
  "/about": "About",
};

function titleCase(value: string) {
  return value.replace(/\b\w/g, (char) => char.toUpperCase());
}

/** Turn a tracked route path into a readable chart label. */
export function formatPageLabel(path: string): string {
  const clean = path.split(/[?#]/)[0] || "/";
  if (STATIC_PAGE_LABELS[clean]) return STATIC_PAGE_LABELS[clean];

  const segments = clean.split("/").filter(Boolean);
  if (segments.length === 0) return "Home";

  try {
    const decoded = segments.map((segment) =>
      decodeURIComponent(segment).replace(/-/g, " ")
    );

    if (decoded[0] === "notes" && decoded[1]) {
      return titleCase(decoded[1]);
    }
    if (decoded[0] === "pdfs" && decoded[1]) {
      const branch = titleCase(decoded[1]);
      return decoded[2] ? `${branch} · Sem ${decoded[2]}` : branch;
    }
    if (decoded[0] === "subjects") {
      if (!decoded[1]) return "Subjects";
      const branch = titleCase(decoded[1]);
      if (!decoded[2]) return `Subjects · ${branch}`;
      if (!decoded[3]) return `Subjects · ${branch} · Sem ${decoded[2]}`;
      return `${titleCase(decoded[3])} · ${branch} · Sem ${decoded[2]}`;
    }
    return titleCase(decoded.join(" · "));
  } catch {
    return clean;
  }
}

const formatCount = (value: number) =>
  Math.round(value).toLocaleString("en-US");

const legendClass = "mt-3 flex-row flex-wrap justify-center gap-x-2 gap-y-1";
const legendItemClass = "flex items-center gap-1.5 px-1.5 py-0.5";

function parseChartDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function withDateRows(data: AnalyticsData["dailyVisits"]) {
  return data.flatMap((row) => {
    const date = parseChartDate(row.date);
    return date ? [{ ...row, date }] : [];
  });
}

function ChartEmpty({ children }: { children: string }) {
  return (
    <p className="grid h-[220px] place-items-center rounded-lg border border-dashed border-border px-4 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

const trendSeries = [
  { key: "views", label: "Page Views", color: "var(--chart-1)" },
  { key: "uniqueVisitors", label: "Unique Visitors", color: "var(--chart-2)" },
  { key: "activeUsers", label: "Active Users", color: "var(--chart-3)" },
] as const;

const trendLegendItems = trendSeries.map((series) => ({
  label: series.label,
  color: series.color,
  value: 0,
}));

function TrafficTrendChart({ data }: { data: AnalyticsData["dailyVisits"] }) {
  const rows = withDateRows(data);
  const hasActivity = rows.some(
    (row) => row.views > 0 || row.uniqueVisitors > 0 || row.activeUsers > 0
  );

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Clock
            className="size-4 text-primary"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          Traffic Trend
        </CardTitle>
        <CardDescription>
          Page views, unique visitors, and active signed-in users over the last
          30 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasActivity ? (
          <ChartEmpty>
            No traffic recorded in the last 30 days. Visits will appear here as
            students browse the site.
          </ChartEmpty>
        ) : (
          <figure className="w-full">
            <LineChart
              className="h-[260px]"
              data={rows}
              accessibility={{
                label:
                  "Page views, unique visitors, and active users over the last 30 days",
                names: {
                  views: "Page views",
                  uniqueVisitors: "Unique visitors",
                  activeUsers: "Active users",
                },
                formatValue: formatCount,
              }}
            >
              <Grid horizontal strokeDasharray="3,3" />
              {trendSeries.map((series) => (
                <Line
                  key={series.key}
                  curve={curveMonotoneX}
                  dataKey={series.key}
                  fadeEdges={false}
                  stroke={series.color}
                  strokeWidth={2}
                />
              ))}
              <XAxis />
              <YAxis formatValue={formatCount} />
              <ChartTooltip
                rows={(point) =>
                  trendSeries.map((series) => ({
                    color: series.color,
                    label: series.label,
                    value: formatCount(Number(point[series.key] ?? 0)),
                  }))
                }
              />
            </LineChart>
            <Legend className={legendClass} items={trendLegendItems}>
              <LegendItem className={legendItemClass}>
                <LegendMarker className="size-2" />
                <LegendLabel className="text-xs" />
              </LegendItem>
            </Legend>
          </figure>
        )}
      </CardContent>
    </Card>
  );
}

const userGrowthSeries = [
  { key: "activeUsers", label: "Active Users", color: "var(--chart-1)" },
  { key: "newUsers", label: "New Users", color: "var(--chart-5)" },
] as const;

const userGrowthLegendItems = userGrowthSeries.map((series) => ({
  label: series.label,
  color: series.color,
  value: 0,
}));

function UserGrowthChart({ data }: { data: AnalyticsData["dailyVisits"] }) {
  const rows = withDateRows(data);
  const hasUsers = rows.some(
    (row) => row.activeUsers > 0 || row.newUsers > 0
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users
            className="size-4 text-primary"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          User Growth
        </CardTitle>
        <CardDescription>
          New signups and active signed-in users over the last 30 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasUsers ? (
          <ChartEmpty>
            No user signups or signed-in activity in the last 30 days.
          </ChartEmpty>
        ) : (
          <figure className="w-full">
            <BarChart
              className="h-[260px]"
              data={rows}
              xDataKey="date"
              accessibility={{
                label: "New users and active users over the last 30 days",
                names: {
                  activeUsers: "Active users",
                  newUsers: "New users",
                },
                formatValue: formatCount,
              }}
            >
              <Grid horizontal strokeDasharray="3,3" />
              {userGrowthSeries.map((series) => (
                <Bar
                  key={series.key}
                  dataKey={series.key}
                  fill={series.color}
                  lineCap="butt"
                />
              ))}
              <BarXAxis maxLabels={{ base: 3, sm: 5, lg: 6 }} />
              <YAxis formatValue={formatCount} />
              <ChartTooltip
                rows={(point) =>
                  userGrowthSeries.map((series) => ({
                    color: series.color,
                    label: series.label,
                    value: formatCount(Number(point[series.key] ?? 0)),
                  }))
                }
              />
            </BarChart>
            <Legend className={legendClass} items={userGrowthLegendItems}>
              <LegendItem className={legendItemClass}>
                <LegendMarker className="size-2" />
                <LegendLabel className="text-xs" />
              </LegendItem>
            </Legend>
          </figure>
        )}
      </CardContent>
    </Card>
  );
}

function TopPagesChart({ data }: { data: AnalyticsData["topPages"] }) {
  const rows = data.map((page) => ({
    label: formatPageLabel(page.path),
    path: page.path,
    views: page.views,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <LayoutGrid
            className="size-4 text-primary"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          Popular Pages
        </CardTitle>
        <CardDescription>Top 10 pages by total views</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <ChartEmpty>
            No page views recorded yet. Popular pages will appear here.
          </ChartEmpty>
        ) : (
          <>
            <BarChart
              className="h-[260px]"
              data={rows}
              xDataKey="label"
              orientation="horizontal"
              margin={{ top: 8, right: 20, bottom: 28, left: 112 }}
              accessibility={{
                label: "Ten most popular pages by views",
                names: { views: "Page views" },
                rowKey: "label",
                rowLabel: "Page",
                valueLabel: "Views",
                formatValue: formatCount,
              }}
            >
              <Grid horizontal={false} vertical fadeVertical />
              <Bar dataKey="views" fill="var(--chart-2)" lineCap={4} />
              <BarYAxis maxLabels={10} />
              <BarXAxis formatValue={formatCount} />
              <ChartTooltip
                rows={(point) => [
                  {
                    color: "var(--chart-2)",
                    label: "Page Views",
                    value: formatCount(Number(point.views ?? 0)),
                  },
                ]}
              />
            </BarChart>

            <ul className="mt-4 space-y-2.5 border-t border-border pt-4">
              {rows.slice(0, 5).map((page, index) => (
                <li
                  key={page.path}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <span className="flex min-w-0 items-start gap-2">
                    <span className="mt-0.5 w-4 shrink-0 text-xs tabular-nums text-muted-foreground">
                      {index + 1}.
                    </span>
                    <span className="min-w-0">
                      <span className="block break-words font-medium text-foreground">
                        {page.label}
                      </span>
                      <span className="block break-all text-xs text-muted-foreground">
                        {page.path}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-medium tabular-nums text-foreground">
                    {formatCount(page.views)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}

const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

interface DistributionItem {
  label: string;
  value: number;
}

function DonutCard({
  title,
  description,
  icon: Icon,
  items,
  emptyText,
  centerLabel,
  className,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  items: DistributionItem[];
  emptyText: string;
  centerLabel: string;
  className?: string;
}) {
  const pieData = items.map((item, index) => ({
    ...item,
    color: PIE_COLORS[index % PIE_COLORS.length],
  }));
  const total = pieData.reduce((sum, item) => sum + item.value, 0);
  const legendItems = pieData.map((item) => ({
    ...item,
    maxValue: total,
  }));

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon
            className="size-4 text-primary"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <ChartEmpty>{emptyText}</ChartEmpty>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-8">
            <PieChart
              className="mx-auto w-full max-w-[200px]"
              data={pieData}
              innerRadius={54}
              padAngle={(1.5 * Math.PI) / 180}
              accessibility={{
                label: title,
                rowLabel: "Category",
                valueLabel: "Views",
                formatValue: formatCount,
              }}
            >
              {pieData.map((item, index) => (
                <PieSlice key={item.label} index={index} />
              ))}
              <PieCenter defaultLabel={centerLabel} />
            </PieChart>
            <Legend
              className="w-full max-w-[220px] flex-col gap-0.5"
              items={legendItems}
            >
              <LegendItem className="flex items-center gap-2 px-2 py-1.5">
                <LegendMarker className="size-2" />
                <LegendLabel className="flex-1 text-xs whitespace-nowrap" />
                <LegendValue
                  className="text-xs"
                  showPercentage
                  formatValue={formatCount}
                />
              </LegendItem>
            </Legend>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AnalyticsCharts({ data }: { data: AnalyticsData }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <TrafficTrendChart data={data.dailyVisits} />
      <UserGrowthChart data={data.dailyVisits} />
      <TopPagesChart data={data.topPages} />
      <DonutCard
        title="Traffic Sources"
        description="Last 30 days grouped by referrer"
        icon={Link2}
        items={data.trafficSources.map((row) => ({
          label: row.source,
          value: row.views,
        }))}
        emptyText="No traffic sources recorded in the last 30 days."
        centerLabel="Visits"
      />
      <DonutCard
        title="Devices"
        description="Last 30 days by device type"
        icon={Monitor}
        items={data.devices.map((row) => ({
          label: row.device,
          value: row.views,
        }))}
        emptyText="No device data recorded in the last 30 days."
        centerLabel="Visits"
      />
      <DonutCard
        className="lg:col-span-2"
        title="Content Distribution"
        description="Published Notes, Syllabus, and Past Questions"
        icon={FileText}
        items={[
          { label: "Notes", value: data.content.totalNotes },
          { label: "Syllabus", value: data.content.totalSyllabus },
          { label: "Past Questions", value: data.content.totalPYQ },
        ]}
        emptyText="No content uploaded yet."
        centerLabel="Total items"
      />
    </div>
  );
}
