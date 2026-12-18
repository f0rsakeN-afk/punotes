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

export function LineChartComponent({ data }: ChartsProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e7e2d9" />
        <XAxis dataKey="date" tick={{ fontSize: 12 }} angle={-45} textAnchor="end" height={80} />
        <YAxis />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="visits" stroke="#b4532a" name="Visits" strokeWidth={2} />
        <Line type="monotone" dataKey="messages" stroke="#78716c" name="Messages" strokeWidth={2} />
        <Line type="monotone" dataKey="activeUsers" stroke="#d97706" name="Active Users" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function BarChartComponent({ data }: ChartsProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e7e2d9" />
        <XAxis dataKey="date" tick={{ fontSize: 12 }} angle={-45} textAnchor="end" height={80} />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="activeUsers" fill="#b4532a" name="Active Users" />
        <Bar dataKey="newUsers" fill="#78716c" name="New Users" />
      </BarChart>
    </ResponsiveContainer>
  );
}