"use client";

import dynamic from "next/dynamic";

export interface ReportChartDatum {
  date: string;
  visits: number;
  uniqueVisitors: number;
  activeUsers: number;
  newUsers: number;
}

interface ChartsWrapperProps {
  data: ReportChartDatum[];
}

const ChartLoadingBlock = () => (
  <div className="h-[300px] animate-pulse rounded-lg bg-muted" aria-hidden="true" />
);

const LineChartComponent = dynamic(
  () => import("./Charts").then((mod) => mod.LineChartComponent),
  {
    ssr: false,
    loading: ChartLoadingBlock,
  }
);

const BarChartComponent = dynamic(
  () => import("./Charts").then((mod) => mod.BarChartComponent),
  {
    ssr: false,
    loading: ChartLoadingBlock,
  }
);

export function ChartsWrapper({ data }: ChartsWrapperProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <LineChartComponent data={data} />
      <BarChartComponent data={data} />
    </div>
  );
}

export function ChartLoading() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ChartLoadingBlock />
      <ChartLoadingBlock />
    </div>
  );
}
