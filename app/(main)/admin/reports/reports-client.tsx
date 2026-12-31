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
import {
  AlertCircle,
  CalendarDays,
  Download,
  RefreshCw,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { apiFetch } from "@/lib/apiClient";
import { ChartsWrapper, ChartLoading } from "./ChartsWrapper";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";

type Period = "daily" | "weekly" | "monthly";

const RANGE_PRESETS = [
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
] as const;

function dateInputValue(daysAgo: number) {
  return format(subDays(new Date(), daysAgo), "yyyy-MM-dd");
}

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
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(dateInputValue(29));
  const [endDate, setEndDate] = useState(dateInputValue(0));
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

  const applyPreset = (days: number) => {
    setLoading(true);
    setError(null);
    setStartDate(dateInputValue(days - 1));
    setEndDate(dateInputValue(0));
    setRefreshKey((key) => key + 1);
  };

  const exportCSV = async () => {
    if (exporting) return;
    setExporting(true);
    try {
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
      toast.success("CSV report downloaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to export CSV");
    } finally {
      setExporting(false);
    }
  };

  const presetActive = (days: number) =>
    startDate === dateInputValue(days - 1) && endDate === dateInputValue(0);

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
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-muted-foreground">
              Quick range
            </span>
            {RANGE_PRESETS.map((preset) => (
              <Button
                key={preset.days}
                type="button"
                size="sm"
                variant={presetActive(preset.days) ? "default" : "outline"}
                className="h-11 sm:h-8"
                aria-pressed={presetActive(preset.days)}
                onClick={() => applyPreset(preset.days)}
              >
                <CalendarDays className="size-3.5" aria-hidden="true" />
                {preset.label}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <label
                htmlFor="report-period"
                className="text-sm font-medium text-foreground"
              >
                Period
              </label>
              <Select
                value={period}
                onValueChange={(value) => {
                  setLoading(true);
                  setError(null);
                  setPeriod(value as Period);
                }}
              >
                <SelectTrigger id="report-period" className="h-11 w-full sm:h-9">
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
              <label
                htmlFor="report-start"
                className="text-sm font-medium text-foreground"
              >
                Start Date
              </label>
              <Input
                id="report-start"
                type="date"
                value={startDate}
                max={endDate}
                className="h-11 sm:h-9"
                onChange={(e) => {
                  setLoading(true);
                  setError(null);
                  setStartDate(e.target.value);
                }}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="report-end"
                className="text-sm font-medium text-foreground"
              >
                End Date
              </label>
              <Input
                id="report-end"
                type="date"
                value={endDate}
                min={startDate}
                className="h-11 sm:h-9"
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
                disabled={loading || exporting || !report}
                size="lg"
                className="h-11 w-full sm:h-10"
              >
                {exporting ? (
                  <RefreshCw
                    data-icon="inline-start"
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Download
                    data-icon="inline-start"
                    className="size-4"
                    aria-hidden="true"
                  />
                )}
                {exporting ? "Exporting..." : "Export CSV"}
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
              className="h-11 sm:h-8"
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
              <SummaryStat
                label="Unique Visitors"
                value={report.summary.uniqueVisitors}
              />
              <SummaryStat
                label="Active Users"
                value={report.summary.activeUsers}
              />
              <SummaryStat label="New Users" value={report.summary.newUsers} />
              <SummaryStat
                label="Submissions"
                value={report.summary.newSubmissions}
              />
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
              <EmptyState
                icon={<CalendarDays className="size-5" aria-hidden="true" />}
                title="No data available for this period"
                description="Try a wider date range or reset to the last 30 days."
                action={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-11 sm:h-8"
                    onClick={() => applyPreset(30)}
                  >
                    Reset to last 30 days
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
