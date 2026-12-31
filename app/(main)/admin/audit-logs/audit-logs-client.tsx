"use client";

import { useEffect, useRef, useState } from "react";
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
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RotateCw,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { formatDateTime } from "@/lib/dates";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  getProfileInitials,
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
  type SafeUserSummary,
} from "@/lib/userProfile";

interface AuditLog {
  id: string;
  action: string;
  createdAt: string;
  details: Record<string, unknown> | null;
  admin: SafeUserSummary;
  target: SafeUserSummary | null;
}

interface AuditLogsResponse {
  logs: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface AuditLogsClientProps {
  initialLogs: AuditLog[];
  initialTotal: number;
}

const actionColors: Record<string, string> = {
  ROLE_CHANGE: "bg-info/10 text-info",
  USER_SUSPEND: "bg-warning/10 text-warning",
  USER_UNSUSPEND: "bg-success/10 text-success",
  USER_BAN: "bg-destructive/10 text-destructive",
  USER_UNBAN: "bg-success/10 text-success",
  PUBLIC_LINK_APPROVE: "bg-success/10 text-success",
  PUBLIC_LINK_REJECT: "bg-destructive/10 text-destructive",
  RESOURCE_REQUEST_FULFILL: "bg-success/10 text-success",
  RESOURCE_REQUEST_DECLINE: "bg-destructive/10 text-destructive",
  RESOURCE_REQUEST_REOPEN: "bg-info/10 text-info",
};

const actionLabels: Record<string, string> = {
  ROLE_CHANGE: "Role Changed",
  USER_SUSPEND: "User Suspended",
  USER_UNSUSPEND: "User Unsuspended",
  USER_BAN: "User Banned",
  USER_UNBAN: "User Unbanned",
  PUBLIC_LINK_APPROVE: "Public Link Approved",
  PUBLIC_LINK_REJECT: "Public Link Rejected",
  RESOURCE_REQUEST_FULFILL: "Resource Request Fulfilled",
  RESOURCE_REQUEST_DECLINE: "Resource Request Declined",
  RESOURCE_REQUEST_REOPEN: "Resource Request Reopened",
};

const detailLabels: Record<string, string> = {
  publicLinkId: "Public link ID",
  publishedId: "Published resource ID",
  adminNotes: "Admin notes",
  resolutionNote: "Resolution note",
  previousStatus: "Previous status",
  fromRole: "Previous role",
  toRole: "New role",
  userId: "User ID",
};

function formatDetailLabel(key: string): string {
  if (detailLabels[key]) return detailLabels[key];
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^./, (char) => char.toUpperCase());
}

function formatDetailValue(value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "string") return value.trim() || "—";
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.length > 0 ? value.map(formatDetailValue).join(", ") : "—";
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return "—";
    return entries
      .map(([nestedKey, nestedValue]) => `${formatDetailLabel(nestedKey)}: ${formatDetailValue(nestedValue)}`)
      .join(" · ");
  }
  return String(value);
}

const SEARCH_DEBOUNCE_MS = 350;

export default function AuditLogsClient({
  initialLogs,
  initialTotal,
}: AuditLogsClientProps) {
  const [logs, setLogs] = useState<AuditLog[]>(initialLogs);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [action, setAction] = useState("all");
  const [searchUser, setSearchUser] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const didMount = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchUser.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchUser]);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }

    const controller = new AbortController();
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (action !== "all") params.set("action", action);
      if (debouncedSearch) params.set("search", debouncedSearch);

      try {
        const data = await apiFetch<AuditLogsResponse>(
          `/api/audit-logs?${params.toString()}`,
          { signal: controller.signal }
        );
        if (!active) return;
        setLogs(data.logs ?? []);
        setTotal(data.pagination?.total ?? 0);
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load audit logs."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, limit, action, debouncedSearch, refreshKey]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const retry = () => setRefreshKey((key) => key + 1);
  const hasFilters = action !== "all" || searchUser.trim().length > 0;
  const clearFilters = () => {
    setAction("all");
    setSearchUser("");
    setDebouncedSearch("");
    setPage(1);
  };

  return (
    <div className="space-y-8">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="audit-action-filter" className="text-sm font-medium text-foreground">
                Action Type
              </label>
              <Select
                value={action}
                onValueChange={(value) => {
                  setAction(value);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  id="audit-action-filter"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All Actions</SelectItem>
                    <SelectItem value="ROLE_CHANGE">Role Changed</SelectItem>
                    <SelectItem value="USER_SUSPEND">User Suspended</SelectItem>
                    <SelectItem value="USER_UNSUSPEND">User Unsuspended</SelectItem>
                    <SelectItem value="USER_BAN">User Banned</SelectItem>
                    <SelectItem value="USER_UNBAN">User Unbanned</SelectItem>
                    <SelectItem value="PUBLIC_LINK_APPROVE">
                      Public Link Approved
                    </SelectItem>
                    <SelectItem value="PUBLIC_LINK_REJECT">
                      Public Link Rejected
                    </SelectItem>
                    <SelectItem value="RESOURCE_REQUEST_FULFILL">
                      Resource Request Fulfilled
                    </SelectItem>
                    <SelectItem value="RESOURCE_REQUEST_DECLINE">
                      Resource Request Declined
                    </SelectItem>
                    <SelectItem value="RESOURCE_REQUEST_REOPEN">
                      Resource Request Reopened
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label htmlFor="audit-user-search" className="text-sm font-medium text-foreground">
                Search admin or target
              </label>
              <Input
                id="audit-user-search"
                type="search"
                placeholder="Search by display name…"
                value={searchUser}
                onChange={(event) => setSearchUser(event.target.value)}
              />
            </div>
          </div>
          {hasFilters ? (
            <div className="flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Audit Trail</CardTitle>
          <CardDescription>
            {total} total entries · Page {page} of {totalPages}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 py-10 text-center"
            >
              <AlertCircle className="size-5 text-destructive" aria-hidden="true" />
              <p className="text-sm text-destructive">{error}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-9 sm:h-8"
                onClick={retry}
              >
                <RotateCw className="size-4" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : loading ? (
            <div role="status" aria-live="polite" className="space-y-4">
              <span className="sr-only">Loading audit logs…</span>
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="flex animate-pulse items-start gap-3 rounded-lg border border-border p-4"
                >
                  <div className="size-9 shrink-0 rounded-full bg-muted sm:size-10" />
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="h-3.5 w-2/3 rounded bg-muted" />
                    <div className="h-3 w-1/3 rounded bg-muted" />
                  </div>
                  <div className="size-8 shrink-0 rounded-md bg-muted" />
                </div>
              ))}
            </div>
          ) : logs.length === 0 ? (
            <EmptyState
              title="No audit logs found"
              description={
                hasFilters
                  ? "Nothing matches these filters. Try another action or display name."
                  : "Administrative actions will appear here once they are recorded."
              }
              action={
                hasFilters ? (
                  <Button type="button" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              {logs.map((log) => {
                const adminName =
                  sanitizeDisplayName(log.admin.displayName) ?? "Unknown admin";
                const adminAvatar = sanitizeProfileImageUrl(
                  log.admin.profileImageUrl
                );
                const targetName = sanitizeDisplayName(
                  log.target?.displayName
                );
                const targetAvatar = sanitizeProfileImageUrl(
                  log.target?.profileImageUrl
                );
                return (
                <div
                  key={log.id}
                  className="rounded-lg border border-border p-4"
                >
                  {/* Header */}
                  <div className="flex items-start gap-3">
                    {/* Admin Avatar */}
                    <Avatar className="size-9 shrink-0 sm:size-10">
                      {adminAvatar && (
                        <AvatarImage
                          src={adminAvatar}
                          alt=""
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      <AvatarFallback>
                        {getProfileInitials(adminName)}
                      </AvatarFallback>
                    </Avatar>

                    {/* Action Details */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                        <span className="font-medium">
                          {adminName}
                        </span>
                        <span className="text-muted-foreground">
                          {actionLabels[log.action] ?? log.action}
                        </span>
                        {targetName && (
                          <>
                            <span className="text-muted-foreground/60">→</span>
                            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
                              <Avatar className="size-5 shrink-0">
                                {targetAvatar && (
                                  <AvatarImage
                                    src={targetAvatar}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    loading="lazy"
                                    decoding="async"
                                  />
                                )}
                                <AvatarFallback className="text-[10px] font-semibold">
                                  {getProfileInitials(targetName)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="min-w-0 break-words">
                                {targetName}
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          className={
                            actionColors[log.action] || "bg-muted text-muted-foreground"
                          }
                        >
                          {log.action}
                        </Badge>
                        <span className="text-xs text-muted-foreground sm:text-sm">
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Expand Button */}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="size-9 shrink-0 sm:size-8"
                      aria-label={
                        expandedId === log.id ? "Hide details" : "Show details"
                      }
                      aria-expanded={expandedId === log.id}
                      onClick={() =>
                        setExpandedId(expandedId === log.id ? null : log.id)
                      }
                    >
                      {expandedId === log.id ? (
                        <ChevronUp className="size-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="size-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>

                  {/* Details */}
                  {expandedId === log.id && log.details && (
                    <div className="mt-4 border-t border-border pt-4">
                      {Object.keys(log.details).length > 0 ? (
                        <dl className="grid gap-x-4 gap-y-2 rounded-lg border border-border bg-muted/40 p-3 text-sm sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
                          {Object.entries(log.details).map(([key, value]) => (
                            <div key={key} className="contents">
                              <dt className="font-medium text-muted-foreground">
                                {formatDetailLabel(key)}
                              </dt>
                              <dd className="min-w-0 break-words whitespace-pre-wrap text-foreground">
                                {formatDetailValue(value)}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No additional details were recorded for this action.
                        </p>
                      )}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
              <div className="text-sm text-muted-foreground">
                Showing {(page - 1) * limit + 1} to{" "}
                {Math.min(page * limit, total)} of {total}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1 || loading}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages || loading}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
