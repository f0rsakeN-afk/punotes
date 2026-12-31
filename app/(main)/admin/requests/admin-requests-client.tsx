"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Inbox,
  Loader2,
  RefreshCw,
  RotateCcw,
  SearchX,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { apiFetch } from "@/lib/apiClient";
import { RESOURCE_TYPE_LABEL } from "@/lib/resourceMeta";
import type {
  AdminResourceRequestView,
  DemandSummary,
} from "@/lib/resourceRequests";
import { format } from "date-fns";

interface AdminRequestsClientProps {
  initialOpen: AdminResourceRequestView[];
  initialResolved: AdminResourceRequestView[];
  initialDemand: DemandSummary;
}

type RequestStatus = "OPEN" | "FULFILLED" | "DECLINED";

const eventLabels: Record<keyof DemandSummary["eventCounts"], string> = {
  SHARE_CLICK: "Share clicks",
  COPY_LINK: "Copy link",
  RESOURCE_PREVIEW: "Previews",
  OUTBOUND_OPEN: "Outbound opens",
  SEARCH_ZERO_RESULT: "Zero-result searches",
  RESOURCE_REQUEST: "Resource requests",
};

function statusBadge(status: RequestStatus) {
  if (status === "FULFILLED") {
    return <Badge variant="success">Fulfilled</Badge>;
  }
  if (status === "DECLINED") {
    return <Badge variant="destructive">Declined</Badge>;
  }
  return <Badge variant="warning">Open</Badge>;
}

function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "MMM d, yyyy");
}

export default function AdminRequestsClient({
  initialOpen,
  initialResolved,
  initialDemand,
}: AdminRequestsClientProps) {
  const [openRequests, setOpenRequests] =
    useState<AdminResourceRequestView[]>(initialOpen);
  const [resolvedRequests, setResolvedRequests] =
    useState<AdminResourceRequestView[]>(initialResolved);
  const [demand, setDemand] = useState<DemandSummary>(initialDemand);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = async () => {
    const overview = await apiFetch<{
      open: AdminResourceRequestView[];
      resolved: AdminResourceRequestView[];
      demand: DemandSummary;
    }>("/api/admin/resource-requests");
    setOpenRequests(overview.open);
    setResolvedRequests(overview.resolved);
    setDemand(overview.demand);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadOverview();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to refresh requests"
      );
    } finally {
      setRefreshing(false);
    }
  };

  const updateStatus = async (
    request: AdminResourceRequestView,
    status: RequestStatus
  ) => {
    const key = `${request.id}:${status}`;
    setBusyKey(key);
    try {
      const resolutionNote = notes[request.id]?.trim();
      const result = await apiFetch<{
        message: string;
        data: AdminResourceRequestView;
      }>("/api/admin/resource-requests", {
        method: "PATCH",
        json: {
          id: request.id,
          status,
          ...(status !== "OPEN" && resolutionNote
            ? { resolutionNote }
            : {}),
        },
      });
      toast.success(result.message);

      if (status === "OPEN") {
        setResolvedRequests((items) =>
          items.filter((item) => item.id !== request.id)
        );
        setOpenRequests((items) => [
          result.data,
          ...items.filter((item) => item.id !== request.id),
        ]);
      } else {
        setOpenRequests((items) =>
          items.filter((item) => item.id !== request.id)
        );
        setResolvedRequests((items) => [
          result.data,
          ...items.filter((item) => item.id !== request.id),
        ]);
      }
      setNotes((current) => {
        const next = { ...current };
        delete next[request.id];
        return next;
      });

      try {
        await loadOverview();
      } catch {
        // Keep the optimistic local update if the follow-up refresh fails.
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update request"
      );
    } finally {
      setBusyKey(null);
    }
  };

  const eventTotal = Object.values(demand.eventCounts).reduce(
    (sum, count) => sum + count,
    0
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Admin"
        title="Resource requests"
        description="Review student requests and see what learners are searching for."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? (
              <Loader2
                data-icon="inline-start"
                className="size-4 animate-spin"
              />
            ) : (
              <RefreshCw data-icon="inline-start" className="size-4" />
            )}
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="py-0">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Open requests</p>
            <p className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {demand.requestCounts.open}
            </p>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Fulfilled</p>
            <p className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {demand.requestCounts.fulfilled}
            </p>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Declined</p>
            <p className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {demand.requestCounts.declined}
            </p>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              Events · {demand.windowDays}d
            </p>
            <p className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {eventTotal.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" aria-hidden="true" />
            Demand insights
          </CardTitle>
          <CardDescription>
            What students are asking for and searching for over the last{" "}
            {demand.windowDays} days.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">
                Top open requests
              </h3>
              {demand.topRequests.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No open requests yet.
                </p>
              ) : (
                <ol className="mt-3 space-y-2">
                  {demand.topRequests.map((item, index) => (
                    <li
                      key={`${item.branch}:${item.semester}:${item.type}:${item.subject ?? ""}`}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <span className="min-w-0">
                        <span className="mr-2 text-xs text-muted-foreground tabular-nums">
                          {index + 1}.
                        </span>
                        <span className="font-medium text-foreground">
                          {item.subject || RESOURCE_TYPE_LABEL[item.type]}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {item.branch} · Semester {item.semester} ·{" "}
                          {RESOURCE_TYPE_LABEL[item.type]}
                        </span>
                      </span>
                      <Badge variant="secondary" className="shrink-0">
                        {item.count}×
                      </Badge>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="rounded-lg border border-border p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <SearchX className="size-4 text-primary" aria-hidden="true" />
                Top zero-result searches
              </h3>
              {demand.topZeroResultSearches.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No zero-result searches recorded yet.
                </p>
              ) : (
                <ol className="mt-3 space-y-2">
                  {demand.topZeroResultSearches.map((item, index) => (
                    <li
                      key={item.query}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="min-w-0 truncate">
                        <span className="mr-2 text-xs text-muted-foreground tabular-nums">
                          {index + 1}.
                        </span>
                        <span className="font-medium text-foreground">
                          {item.query}
                        </span>
                      </span>
                      <Badge variant="secondary" className="shrink-0">
                        {item.count}×
                      </Badge>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Interaction events
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(eventLabels) as Array<
                keyof DemandSummary["eventCounts"]
              >).map((key) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground"
                >
                  {eventLabels[key]}
                  <span className="font-semibold text-foreground tabular-nums">
                    {demand.eventCounts[key].toLocaleString()}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="open" className="gap-4">
        <TabsList>
          <TabsTrigger value="open">
            Open ({openRequests.length})
          </TabsTrigger>
          <TabsTrigger value="resolved">
            Resolved ({resolvedRequests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="open">
          {openRequests.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                <span
                  aria-hidden="true"
                  className="grid size-10 place-items-center rounded-full border border-border bg-muted/40 text-muted-foreground"
                >
                  <Inbox className="size-4" />
                </span>
                <p className="text-sm font-medium text-foreground">
                  No open requests
                </p>
                <p className="text-xs text-muted-foreground">
                  New student requests will appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {openRequests.map((request) => {
                const fulfillKey = `${request.id}:FULFILLED`;
                const declineKey = `${request.id}:DECLINED`;
                const busy =
                  busyKey === fulfillKey || busyKey === declineKey;
                return (
                  <Card key={request.id}>
                    <CardContent className="space-y-4 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-heading text-base font-semibold tracking-tight text-foreground">
                              {request.subject ||
                                RESOURCE_TYPE_LABEL[request.type]}
                            </h3>
                            <Badge variant="outline">
                              {RESOURCE_TYPE_LABEL[request.type]}
                            </Badge>
                            {statusBadge(request.status)}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {request.branch} · Semester {request.semester} ·{" "}
                            {formatDate(request.createdAt)}
                          </p>
                        </div>
                        <Clock
                          className="size-4 shrink-0 text-muted-foreground/60"
                          aria-hidden="true"
                        />
                      </div>

                      {request.note ? (
                        <p className="whitespace-pre-line rounded-lg bg-muted/40 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                          {request.note}
                        </p>
                      ) : null}

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Input
                          value={notes[request.id] ?? ""}
                          onChange={(event) =>
                            setNotes((current) => ({
                              ...current,
                              [request.id]: event.target.value,
                            }))
                          }
                          placeholder="Optional resolution note for the audit trail"
                          maxLength={500}
                          disabled={busy}
                          aria-label={`Resolution note for ${request.subject || RESOURCE_TYPE_LABEL[request.type]}`}
                          className="sm:flex-1"
                        />
                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              void updateStatus(request, "FULFILLED")
                            }
                            disabled={busy || request.status !== "OPEN"}
                          >
                            {busyKey === fulfillKey ? (
                              <Loader2
                                data-icon="inline-start"
                                className="size-3.5 animate-spin"
                              />
                            ) : (
                              <CheckCircle2
                                data-icon="inline-start"
                                className="size-3.5"
                              />
                            )}
                            Fulfill
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="text-destructive hover:text-destructive"
                            onClick={() =>
                              void updateStatus(request, "DECLINED")
                            }
                            disabled={busy || request.status !== "OPEN"}
                          >
                            {busyKey === declineKey ? (
                              <Loader2
                                data-icon="inline-start"
                                className="size-3.5 animate-spin"
                              />
                            ) : (
                              <XCircle
                                data-icon="inline-start"
                                className="size-3.5"
                              />
                            )}
                            Decline
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="resolved">
          {resolvedRequests.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                <span
                  aria-hidden="true"
                  className="grid size-10 place-items-center rounded-full border border-border bg-muted/40 text-muted-foreground"
                >
                  <ClipboardList className="size-4" />
                </span>
                <p className="text-sm font-medium text-foreground">
                  No resolved requests
                </p>
                <p className="text-xs text-muted-foreground">
                  Fulfilled and declined requests will appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {resolvedRequests.map((request) => {
                const key = `${request.id}:OPEN`;
                const busy = busyKey === key;
                return (
                  <Card key={request.id}>
                    <CardContent className="space-y-4 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-heading text-base font-semibold tracking-tight text-foreground">
                              {request.subject ||
                                RESOURCE_TYPE_LABEL[request.type]}
                            </h3>
                            <Badge variant="outline">
                              {RESOURCE_TYPE_LABEL[request.type]}
                            </Badge>
                            {statusBadge(request.status)}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {request.branch} · Semester {request.semester} ·{" "}
                            {formatDate(request.resolvedAt ?? request.updatedAt)}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void updateStatus(request, "OPEN")}
                          disabled={busy}
                        >
                          {busy ? (
                            <Loader2
                              data-icon="inline-start"
                              className="size-3.5 animate-spin"
                            />
                          ) : (
                            <RotateCcw
                              data-icon="inline-start"
                              className="size-3.5"
                            />
                          )}
                          Reopen
                        </Button>
                      </div>

                      {request.note ? (
                        <p className="whitespace-pre-line rounded-lg bg-muted/40 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                          {request.note}
                        </p>
                      ) : null}

                      {request.resolutionNote ? (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          <span className="font-medium text-foreground">
                            Resolution:
                          </span>{" "}
                          {request.resolutionNote}
                        </p>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
