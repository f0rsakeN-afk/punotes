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
  Loader2,
  RotateCw,
} from "lucide-react";
import { format } from "date-fns";
import { apiFetch } from "@/lib/apiClient";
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
      if (debouncedSearch) params.set("userId", debouncedSearch);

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
                Search User ID
              </label>
              <Input
                id="audit-user-search"
                placeholder="Enter user ID to filter..."
                value={searchUser}
                onChange={(event) => setSearchUser(event.target.value)}
              />
            </div>
          </div>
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
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Loading audit logs...
            </div>
          ) : logs.length === 0 ? (
            <div role="status" className="py-10 text-center text-sm text-muted-foreground">
              No audit logs found
            </div>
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
                          {format(new Date(log.createdAt), "PPP p")}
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
                      <div className="overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-sm">
                        <pre>{JSON.stringify(log.details, null, 2)}</pre>
                      </div>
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
