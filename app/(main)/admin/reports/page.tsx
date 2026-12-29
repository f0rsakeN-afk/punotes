"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axios from "axios";
import { format, subDays } from "date-fns";
import { Download } from "lucide-react";
import { ChartsWrapper, ChartLoading } from "./ChartsWrapper";
import { PageHeader } from "@/components/shared/PageHeader";

type Period = "daily" | "weekly" | "monthly";

function SummaryStat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="py-0">
      <CardContent className="p-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 font-heading text-2xl font-semibold tracking-tight tabular-nums text-foreground">
          {value.toLocaleString()}
        </p>
      </CardContent>
    </Card>
  );
}

interface ReportData {
  period: string;
  dateRange: { start: string; end: string };
  summary: {
    totalMessages: number;
    totalReactions: number;
    totalVisits: number;
    activeUsers: number;
    newUsers: number;
  };
  data: Array<{
    date: string;
    messages: number;
    reactions: number;
    visits: number;
    activeUsers: number;
    newUsers: number;
  }>;
}

export default function ReportsPage() {
  const [period, setPeriod] = useState<Period>("daily");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(
    format(subDays(new Date(), 30), "yyyy-MM-dd")
  );
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const fetchReport = async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {
        period,
        startDate,
        endDate,
      };

      const response = await axios.get("/api/reports/usage", { params });
      setReport(response.data);
    } catch (error) {
      console.error("Failed to fetch report:", error);
    } finally {
      setLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
  useEffect(() => {
    fetchReport();
  }, [period, startDate, endDate]);

  const exportCSV = async () => {
    try {
      const params: Record<string, string> = {
        period,
        startDate,
        endDate,
        format: "csv",
      };

      const response = await axios.get("/api/reports/usage", {
        params,
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `usage-report-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (error) {
      console.error("Failed to export CSV:", error);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Usage Reports"
        description="Track platform activity and engagement metrics."
      />

      {/* Report Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Report Settings</CardTitle>
          <CardDescription>Configure the report parameters</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <label htmlFor="report-period" className="text-sm font-medium text-foreground">Period</label>
              <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
                <SelectTrigger id="report-period" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label htmlFor="report-start" className="text-sm font-medium text-foreground">Start Date</label>
              <Input
                id="report-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="report-end" className="text-sm font-medium text-foreground">End Date</label>
              <Input
                id="report-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="space-y-2 flex items-end">
              <Button
                onClick={exportCSV}
                disabled={loading || !report}
                size="lg"
                className="w-full"
              >
                <Download data-icon="inline-start" className="size-4" />
                Export CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {report ? (
          <>
            <SummaryStat label="Messages" value={report.summary.totalMessages} />
            <SummaryStat label="Reactions" value={report.summary.totalReactions} />
            <SummaryStat label="Visits" value={report.summary.totalVisits} />
            <SummaryStat label="Active Users" value={report.summary.activeUsers} />
            <SummaryStat label="New Users" value={report.summary.newUsers} />
          </>
        ) : (
          Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="py-0">
              <CardContent className="p-5">
                <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                <div className="mt-2 h-7 w-16 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Charts */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Overview</CardTitle>
          <CardDescription>Trends over time</CardDescription>
        </CardHeader>
        <CardContent>
          {report && report.data.length > 0 ? (
            <ChartsWrapper data={report.data} />
          ) : loading ? (
            <ChartLoading />
          ) : (
            <p className="py-12 text-center text-muted-foreground">
              No data available for this period
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}