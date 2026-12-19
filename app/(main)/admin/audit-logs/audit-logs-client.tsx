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
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChevronDown, ChevronUp } from "lucide-react";
import axios from "axios";
import { format } from "date-fns";

interface AuditLog {
  id: string;
  action: string;
  createdAt: string;
  details: Record<string, unknown> | null;
  admin: {
    id: string;
    email: string;
    displayName: string | null;
    profileImageUrl: string | null;
  };
  target: {
    id: string;
    email: string;
    displayName: string | null;
    profileImageUrl: string | null;
  } | null;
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
};

const actionLabels: Record<string, string> = {
  ROLE_CHANGE: "Role Changed",
  USER_SUSPEND: "User Suspended",
  USER_UNSUSPEND: "User Unsuspended",
  USER_BAN: "User Banned",
  USER_UNBAN: "User Unbanned",
};

export default function AuditLogsClient({
  initialLogs,
  initialTotal,
}: AuditLogsClientProps) {
  const [logs, setLogs] = useState<AuditLog[]>(initialLogs);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [action, setAction] = useState("all");
  const [searchUser, setSearchUser] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params: Record<string, string | number> = {
        page,
        limit,
      };

      if (action !== "all") {
        params.action = action;
      }

      if (searchUser.trim()) {
        params.userId = searchUser;
      }

      const response = await axios.get("/api/audit-logs", { params });
      setLogs(response.data.logs);
      setTotal(response.data.pagination.total);
    } catch (error) {
      console.error("Failed to fetch audit logs:", error);
    } finally {
      setLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
  useEffect(() => {
    fetchLogs();
  }, [page, action, searchUser]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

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
              <label id="audit-action-label" className="text-sm font-medium text-foreground">Action Type</label>
              <Select
                value={action}
                onValueChange={(v) => {
                  setAction(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full" aria-labelledby="audit-action-label" aria-label="Filter by action type">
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
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label htmlFor="audit-user-search" className="text-sm font-medium text-foreground">Search User ID</label>
              <Input
                id="audit-user-search"
                placeholder="Enter user ID to filter..."
                value={searchUser}
                onChange={(e) => {
                  setSearchUser(e.target.value);
                  setPage(1);
                }}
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
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Loading audit logs...
            </div>
          ) : logs.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No audit logs found
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-border p-4"
                >
                  {/* Header */}
                  <div className="flex items-start gap-3">
                    {/* Admin Avatar */}
                    <Avatar className="size-9 shrink-0 sm:size-10">
                      <AvatarImage src={log.admin.profileImageUrl || undefined} alt={log.admin.displayName || log.admin.email} />
                      <AvatarFallback>{log.admin.email[0]}</AvatarFallback>
                    </Avatar>

                    {/* Action Details */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                        <span className="font-medium">{log.admin.displayName || log.admin.email}</span>
                        <span className="text-muted-foreground">{actionLabels[log.action]}</span>
                        {log.target && (
                          <>
                            <span className="text-muted-foreground/60">→</span>
                            <span className="min-w-0 break-words font-medium">
                              {log.target.displayName || log.target.email}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          className={actionColors[log.action] || "bg-muted text-muted-foreground"}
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
                      variant="ghost"
                      size="icon-sm"
                      className="shrink-0"
                      aria-label={expandedId === log.id ? "Hide details" : "Show details"}
                      aria-expanded={expandedId === log.id}
                      onClick={() =>
                        setExpandedId(expandedId === log.id ? null : log.id)
                      }
                    >
                      {expandedId === log.id ? (
                        <ChevronUp className="size-4" />
                      ) : (
                        <ChevronDown className="size-4" />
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
              ))}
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
