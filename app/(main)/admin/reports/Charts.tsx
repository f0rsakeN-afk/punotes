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
import type { ReportChartDatum } from "./ChartsWrapper";

interface ChartsProps {
  data: ReportChartDatum[];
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

function ChartTable({ data, label }: { data: ReportChartDatum[]; label: string }) {
  return (
    <table className="sr-only">
      <caption>{label}</caption>
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">Visits</th>
          <th scope="col">Unique visitors</th>
          <th scope="col">Active users</th>
          <th scope="col">New users</th>
        </tr>
      </thead>
      <tbody>
        {data.map((row) => (
          <tr key={row.date}>
            <th scope="row">{row.date}</th>
            <td>{row.visits}</td>
            <td>{row.uniqueVisitors}</td>
            <td>{row.activeUsers}</td>
            <td>{row.newUsers}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function LineChartComponent({ data }: ChartsProps) {
  return (
    <>
      <figure aria-label="Visits and activity trend over time">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="date"
              tick={tick}
              stroke="var(--border)"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis tick={tick} stroke="var(--border)" allowDecimals={false} />
            <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} />
            <Legend wrapperStyle={legendStyle} />
            <Line type="monotone" dot={false} dataKey="visits" stroke="var(--chart-1)" name="Visits" strokeWidth={2} />
            <Line type="monotone" dot={false} dataKey="uniqueVisitors" stroke="var(--chart-5)" name="Unique Visitors" strokeWidth={2} />
            <Line type="monotone" dot={false} dataKey="activeUsers" stroke="var(--chart-3)" name="Active Users" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </figure>
      <ChartTable data={data} label="Visits and activity trend data" />
    </>
  );
}

export function BarChartComponent({ data }: ChartsProps) {
  return (
    <>
      <figure aria-label="User growth over time">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="date"
              tick={tick}
              stroke="var(--border)"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis tick={tick} stroke="var(--border)" allowDecimals={false} />
            <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} />
            <Legend wrapperStyle={legendStyle} />
            <Bar dataKey="activeUsers" fill="var(--chart-1)" name="Active Users" />
            <Bar dataKey="newUsers" fill="var(--chart-5)" name="New Users" />
          </BarChart>
        </ResponsiveContainer>
      </figure>
      <ChartTable data={data} label="User growth data" />
    </>
  );
}
