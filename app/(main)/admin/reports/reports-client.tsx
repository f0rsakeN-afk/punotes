"use client";

import { useEffect, useState } from "react";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { format, subDays } from "date-fns";
import { AlertCircle, Download, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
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

export interface ReportData {
  period: string;
  dateRange: { start: string; end: string };
  summary: {
    totalVisits: number;
    uniqueVisitors: number;
    activeUsers: number;
    newUsers: number;
    newSubmissions: number;
  };
  data: Array<{
    date: string;
    visits: number;
    uniqueVisitors: number;
    activeUsers: number;
    newUsers: number;
  }>;
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error || "Failed to fetch report";
  } catch {
    return "Failed to fetch report";
  }
}

export default function ReportsClient() {
  const [period, setPeriod] = useState<Period>("daily");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(
    format(subDays(new Date(), 30), "yyyy-MM-dd")
  );
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const load = async () => {
      try {
        const params = new URLSearchParams({ period, startDate, endDate });
        const data = await apiFetch<ReportData>(
          `/api/reports/usage?${params.toString()}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (!active) return;
        setReport(data);
        setError(null);
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        setReport(null);
        setError(err instanceof Error ? err.message : "Failed to fetch report");
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [period, startDate, endDate, refreshKey]);

  const reloadReport = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((key) => key + 1);
  };

  const exportCSV = async () => {
    try {
      setError(null);
      const params = new URLSearchParams({
        period,
        startDate,
        endDate,
        format: "csv",
      });
      const res = await fetch(`/api/reports/usage?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(await parseErrorMessage(res));
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `usage-report-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export CSV");
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Usage Reports"
        description="Track platform activity and engagement metrics."
      />

      <Card>
        <CardHeader>
          <CardTitle>Report Settings</CardTitle>
          <CardDescription>Configure the report parameters</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <label htmlFor="report-period" className="text-sm font-medium text-foreground">Period</label>
              <Select
                value={period}
                onValueChange={(value) => {
                  setLoading(true);
                  setError(null);
                  setPeriod(value as Period);
                }}
              >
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
                max={endDate}
                onChange={(e) => {
                  setLoading(true);
                  setError(null);
                  setStartDate(e.target.value);
                }}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="report-end" className="text-sm font-medium text-foreground">End Date</label>
              <Input
                id="report-end"
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => {
                  setLoading(true);
                  setError(null);
                  setEndDate(e.target.value);
                }}
              />
            </div>

            <div className="flex items-end">
              <Button
                type="button"
                onClick={exportCSV}
                disabled={loading || !report}
                size="lg"
                className="w-full"
              >
                <Download
                  data-icon="inline-start"
                  className="size-4"
                  aria-hidden="true"
                />
                Export CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Could not load report</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 sm:h-8"
              onClick={reloadReport}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {(report || loading) && (
        <div
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
          aria-busy={loading}
        >
          {report ? (
            <>
              <SummaryStat label="Visits" value={report.summary.totalVisits} />
              <SummaryStat label="Unique Visitors" value={report.summary.uniqueVisitors} />
              <SummaryStat label="Active Users" value={report.summary.activeUsers} />
              <SummaryStat label="New Users" value={report.summary.newUsers} />
              <SummaryStat label="Submissions" value={report.summary.newSubmissions} />
            </>
          ) : (
            Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="py-0" aria-hidden="true">
                <CardContent className="p-5">
                  <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                  <div className="mt-2 h-7 w-16 animate-pulse rounded bg-muted" />
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {(report || loading) && (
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
      )}
    </div>
  );
}
