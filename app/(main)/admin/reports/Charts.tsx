"use client";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface ChartsProps {
  data: Array<{
    date: string;
    messages: number;
    visits: number;
    newUsers: number;
    activeUsers: number;
  }>;
}

const tick = { fontSize: 12, fill: "var(--muted-foreground)" };
const tooltipContentStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius)",
  color: "var(--popover-foreground)",
  fontSize: "0.75rem",
  boxShadow: "var(--shadow-lg)",
};
const tooltipLabelStyle = { color: "var(--foreground)" };
const legendStyle = { fontSize: 12, color: "var(--muted-foreground)" };

export function LineChartComponent({ data }: ChartsProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis
          dataKey="date"
          tick={tick}
          stroke="var(--border)"
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis tick={tick} stroke="var(--border)" />
        <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} />
        <Legend wrapperStyle={legendStyle} />
        <Line type="monotone" dataKey="visits" stroke="var(--chart-1)" name="Visits" strokeWidth={2} />
        <Line type="monotone" dataKey="messages" stroke="var(--chart-5)" name="Messages" strokeWidth={2} />
        <Line type="monotone" dataKey="activeUsers" stroke="var(--chart-3)" name="Active Users" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function BarChartComponent({ data }: ChartsProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis
          dataKey="date"
          tick={tick}
          stroke="var(--border)"
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis tick={tick} stroke="var(--border)" />
        <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} />
        <Legend wrapperStyle={legendStyle} />
        <Bar dataKey="activeUsers" fill="var(--chart-1)" name="Active Users" />
        <Bar dataKey="newUsers" fill="var(--chart-5)" name="New Users" />
      </BarChart>
    </ResponsiveContainer>
  );
}
