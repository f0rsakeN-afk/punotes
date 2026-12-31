"use client";

import { curveMonotoneX } from "d3-shape";
import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import {
  Legend,
  LegendItem,
  LegendLabel,
  LegendMarker,
} from "@/components/charts/legend";
import { Line, LineChart } from "@/components/charts/line-chart";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { YAxis } from "@/components/charts/y-axis";
import type { ReportChartDatum } from "./ChartsWrapper";

interface ChartsProps {
  data: ReportChartDatum[];
}

const lineSeries = [
  { key: "visits", label: "Visits", color: "var(--chart-1)" },
  { key: "uniqueVisitors", label: "Unique Visitors", color: "var(--chart-5)" },
  { key: "activeUsers", label: "Active Users", color: "var(--chart-3)" },
] as const;

const barSeries = [
  { key: "activeUsers", label: "Active Users", color: "var(--chart-1)" },
  { key: "newUsers", label: "New Users", color: "var(--chart-5)" },
] as const;

const lineLegendItems = lineSeries.map((series) => ({
  label: series.label,
  color: series.color,
  value: 0,
}));

const barLegendItems = barSeries.map((series) => ({
  label: series.label,
  color: series.color,
  value: 0,
}));

const formatCount = (value: number) =>
  Math.round(value).toLocaleString("en-US");

const legendClass =
  "mt-3 flex-row flex-wrap justify-center gap-x-2 gap-y-1";
const legendItemClass = "flex items-center gap-1.5 px-1.5 py-0.5";

// The API returns YYYY-MM-DD keys; parse as local days so ticks never shift.
function parseChartDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function withLocalDates(data: ReportChartDatum[]) {
  return data.flatMap((row) => {
    const date = parseChartDate(row.date);
    return date ? [{ ...row, date }] : [];
  });
}

export function LineChartComponent({ data }: ChartsProps) {
  const rows = withLocalDates(data);

  return (
    <figure className="w-full" aria-label="Visits and activity trend over time">
      <LineChart
        className="h-[300px]"
        data={rows}
        accessibility={{
          label: "Visits and activity trend over time",
          names: {
            visits: "Visits",
            uniqueVisitors: "Unique visitors",
            activeUsers: "Active users",
          },
          formatValue: formatCount,
        }}
      >
        <Grid horizontal strokeDasharray="3,3" />
        {lineSeries.map((series) => (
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
            lineSeries.map((series) => ({
              color: series.color,
              label: series.label,
              value: formatCount(Number(point[series.key] ?? 0)),
            }))
          }
        />
      </LineChart>
      <Legend className={legendClass} items={lineLegendItems}>
        <LegendItem className={legendItemClass}>
          <LegendMarker className="size-2" />
          <LegendLabel className="text-xs" />
        </LegendItem>
      </Legend>
    </figure>
  );
}

export function BarChartComponent({ data }: ChartsProps) {
  const rows = withLocalDates(data);

  return (
    <figure className="w-full" aria-label="User growth over time">
      <BarChart
        className="h-[300px]"
        data={rows}
        xDataKey="date"
        accessibility={{
          label: "User growth over time",
          names: {
            activeUsers: "Active users",
            newUsers: "New users",
          },
          formatValue: formatCount,
        }}
      >
        <Grid horizontal strokeDasharray="3,3" />
        {barSeries.map((series) => (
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
            barSeries.map((series) => ({
              color: series.color,
              label: series.label,
              value: formatCount(Number(point[series.key] ?? 0)),
            }))
          }
        />
      </BarChart>
      <Legend className={legendClass} items={barLegendItems}>
        <LegendItem className={legendItemClass}>
          <LegendMarker className="size-2" />
          <LegendLabel className="text-xs" />
        </LegendItem>
      </Legend>
    </figure>
  );
}
