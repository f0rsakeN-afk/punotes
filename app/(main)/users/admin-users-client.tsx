"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Loader2, RotateCw, Users } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/EmptyState";
import { apiFetch } from "@/lib/apiClient";
import type {
  AdminUserRole,
  AdminUserStatus,
  AdminUserView,
  DirectoryUserView,
} from "@/lib/adminUsers";
import {
  getProfileInitials,
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "@/lib/userProfile";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 350;
const UNNAMED_USER = "Unnamed user";

const roleLabels: Record<AdminUserRole, string> = {
  USER: "User",
  ADMIN: "Admin",
};

const statusLabels: Record<AdminUserStatus, string> = {
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  BANNED: "Banned",
};

const statusVariants: Record<
  AdminUserStatus,
  "success" | "warning" | "destructive"
> = {
  ACTIVE: "success",
  SUSPENDED: "warning",
  BANNED: "destructive",
};

const adminDateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

interface NormalizedUser {
  displayName: string;
  profileImageUrl: string | null;
  role: AdminUserRole;
  status: AdminUserStatus;
  createdAt: string | null;
  lastSeenAt: string | null;
  suspendedAt: string | null;
  suspendedUntil: string | null;
}

function sanitizeIsoDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeUser(
  raw: Partial<AdminUserView> | null | undefined
): NormalizedUser {
  return {
    displayName: sanitizeDisplayName(raw?.displayName) ?? UNNAMED_USER,
    profileImageUrl: sanitizeProfileImageUrl(raw?.profileImageUrl),
    role: raw && "role" in raw && raw.role === "ADMIN" ? "ADMIN" : "USER",
    status:
      raw && "status" in raw && raw.status === "SUSPENDED"
        ? "SUSPENDED"
        : raw && "status" in raw && raw.status === "BANNED"
          ? "BANNED"
          : "ACTIVE",
    createdAt: sanitizeIsoDate(raw?.createdAt),
    lastSeenAt: sanitizeIsoDate(raw?.lastSeenAt),
    suspendedAt: sanitizeIsoDate(raw?.suspendedAt),
    suspendedUntil: sanitizeIsoDate(raw?.suspendedUntil),
  };
}

function formatAdminDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return adminDateFormatter.format(date);
}

function DateCell({ value }: { value: string | null }) {
  const formatted = formatAdminDate(value);
  if (!formatted || !value) {
    return <span className="text-muted-foreground">Unknown</span>;
  }
  return (
    <time dateTime={value} title={value}>
      {formatted}
    </time>
  );
}

function SuspensionWindow({
  suspendedAt,
  suspendedUntil,
}: {
  suspendedAt: string | null;
  suspendedUntil: string | null;
}) {
  const since = formatAdminDate(suspendedAt);
  const until = formatAdminDate(suspendedUntil);
  if (since && until) return <>Since {since} · until {until}</>;
  if (since) return <>Since {since} · no end date</>;
  if (until) return <>Until {until}</>;
  return <>No end date</>;
}

interface UsersResponseBody {
  data?: unknown;
  pagination?: {
    total?: unknown;
  };
}

interface AdminUsersClientProps {
  initialUsers: Array<AdminUserView | DirectoryUserView>;
  initialTotal: number;
  isAdmin: boolean;
}

function getRequestKey(
  page: number,
  search: string,
  isAdmin: boolean,
  role: "all" | AdminUserRole,
  status: "all" | AdminUserStatus,
  refreshKey: number
): string {
  return `${page}|${search}|${isAdmin ? role : "all"}|${isAdmin ? status : "all"}|${refreshKey}`;
}

export default function AdminUsersClient({
  initialUsers,
  initialTotal,
  isAdmin,
}: AdminUsersClientProps) {
  const [users, setUsers] = useState<NormalizedUser[]>(() =>
    initialUsers.map(normalizeUser)
  );
  const [total, setTotal] = useState(() =>
    Number.isFinite(initialTotal) && initialTotal > 0
      ? Math.floor(initialTotal)
      : 0
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState<"all" | AdminUserRole>("all");
  const [status, setStatus] = useState<"all" | AdminUserStatus>("all");
  const [refreshKey, setRefreshKey] = useState(0);
  const lastRequestedKey = useRef(
    getRequestKey(1, "", isAdmin, "all", "all", 0)
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const requestKey = getRequestKey(
      page,
      debouncedSearch,
      isAdmin,
      role,
      status,
      refreshKey
    );
    // Skip the initial render (and StrictMode re-run) because the server
    // already provided page 1. Compare against the last emitted request key
    // so returning to the default query after filtering still refetches.
    if (requestKey === lastRequestedKey.current) return;
    lastRequestedKey.current = requestKey;

    const controller = new AbortController();
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (isAdmin && role !== "all") params.set("role", role);
      if (isAdmin && status !== "all") params.set("status", status);

      try {
        const payload = await apiFetch<unknown>(
          `/api/users?${params.toString()}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (!active) return;

        const body =
          payload && typeof payload === "object"
            ? (payload as UsersResponseBody)
            : null;
        const rawUsers = Array.isArray(body?.data) ? body.data : [];
        const nextUsers = rawUsers
          .filter(
            (item): item is Partial<AdminUserView> =>
              typeof item === "object" && item !== null
          )
          .map(normalizeUser);
        const rawTotal = body?.pagination?.total;
        const nextTotal =
          typeof rawTotal === "number" &&
          Number.isFinite(rawTotal) &&
          rawTotal >= 0
            ? Math.floor(rawTotal)
            : nextUsers.length;
        const nextTotalPages = Math.max(1, Math.ceil(nextTotal / PAGE_SIZE));

        if (page > nextTotalPages) {
          setTotal(nextTotal);
          setPage(nextTotalPages);
          return;
        }

        setUsers(nextUsers);
        setTotal(nextTotal);
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load users."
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
  }, [page, debouncedSearch, role, status, refreshKey, isAdmin]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const displayPage = Math.min(page, totalPages);
  const hasActiveFilters = useMemo(
    () =>
      searchInput.trim().length > 0 ||
      (isAdmin && (role !== "all" || status !== "all")),
    [searchInput, isAdmin, role, status]
  );

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setRole("all");
    setStatus("all");
    setPage(1);
  };

  const retry = () => setRefreshKey((key) => key + 1);

  const handleRoleChange = (value: string) => {
    setRole(value === "USER" || value === "ADMIN" ? value : "all");
    setPage(1);
  };

  const handleStatusChange = (value: string) => {
    setStatus(
      value === "ACTIVE" || value === "SUSPENDED" || value === "BANNED"
        ? value
        : "all"
    );
    setPage(1);
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className={
              isAdmin
                ? "grid grid-cols-1 gap-4 md:grid-cols-3"
                : "grid grid-cols-1 gap-4 md:max-w-md"
            }
          >
            <div className="space-y-2">
              <label
                htmlFor="admin-users-search"
                className="text-sm font-medium text-foreground"
              >
                Search users
              </label>
              <Input
                id="admin-users-search"
                type="search"
                placeholder="Search by display name..."
                value={searchInput}
                maxLength={80}
                autoComplete="off"
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>

            {isAdmin ? (
              <>
                <div className="space-y-2">
                  <label
                    htmlFor="admin-users-role-filter"
                    className="text-sm font-medium text-foreground"
                  >
                    Role
                  </label>
                  <Select value={role} onValueChange={handleRoleChange}>
                    <SelectTrigger
                      id="admin-users-role-filter"
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="all">All roles</SelectItem>
                        <SelectItem value="USER">User</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="admin-users-status-filter"
                    className="text-sm font-medium text-foreground"
                  >
                    Status
                  </label>
                  <Select value={status} onValueChange={handleStatusChange}>
                    <SelectTrigger
                      id="admin-users-status-filter"
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="ACTIVE">Active</SelectItem>
                        <SelectItem value="SUSPENDED">Suspended</SelectItem>
                        <SelectItem value="BANNED">Banned</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : null}
          </div>

          {hasActiveFilters ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 sm:h-8"
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Users
            {loading ? (
              <>
                <Loader2
                  className="size-4 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="sr-only">Loading users</span>
              </>
            ) : null}
          </CardTitle>
          <CardDescription aria-live="polite">
            {total} {total === 1 ? "user" : "users"} · Page {displayPage} of{" "}
            {totalPages}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 py-10 text-center"
            >
              <AlertCircle
                className="size-5 text-destructive"
                aria-hidden="true"
              />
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
          ) : loading && users.length === 0 ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Loading users...
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={<Users className="size-5" aria-hidden="true" />}
              title={
                hasActiveFilters ? "No matching users" : "No users found"
              }
              description={
                hasActiveFilters
                  ? "Try a different display name or clear the filters."
                  : "Registered accounts will appear here once they sign in."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 sm:h-8"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div
                aria-busy={loading}
                className={
                  loading ? "opacity-60 transition-opacity" : undefined
                }
              >
                <Table>
                  <TableCaption className="sr-only">
                    Registered users
                  </TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">User</TableHead>
                      {isAdmin ? (
                        <>
                          <TableHead scope="col">Role</TableHead>
                          <TableHead scope="col">Status</TableHead>
                          <TableHead scope="col">Joined</TableHead>
                          <TableHead scope="col">Last seen</TableHead>
                        </>
                      ) : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user, index) => (
                      <TableRow key={`${displayPage}-${index}`}>
                        <TableCell className="min-w-56 whitespace-normal">
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar className="size-9 shrink-0">
                              {user.profileImageUrl ? (
                                <AvatarImage
                                  src={user.profileImageUrl}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                  decoding="async"
                                />
                              ) : null}
                              <AvatarFallback className="text-xs font-semibold">
                                {getProfileInitials(user.displayName)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="min-w-0 font-medium break-words text-foreground">
                              {user.displayName}
                            </span>
                          </div>
                        </TableCell>

                        {isAdmin ? (
                          <>
                            <TableCell>
                              <Badge
                                variant={
                                  user.role === "ADMIN" ? "default" : "outline"
                                }
                              >
                                {roleLabels[user.role]}
                              </Badge>
                            </TableCell>
                            <TableCell className="whitespace-normal">
                              <div className="space-y-1">
                                <Badge variant={statusVariants[user.status]}>
                                  {statusLabels[user.status]}
                                </Badge>
                                {user.status === "SUSPENDED" ? (
                                  <p className="text-xs text-muted-foreground">
                                    <SuspensionWindow
                                      suspendedAt={user.suspendedAt}
                                      suspendedUntil={user.suspendedUntil}
                                    />
                                  </p>
                                ) : null}
                              </div>
                            </TableCell>
                            <TableCell>
                              <DateCell value={user.createdAt} />
                            </TableCell>
                            <TableCell>
                              <DateCell value={user.lastSeenAt} />
                            </TableCell>
                          </>
                        ) : null}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted-foreground">
                  <span>
                    Page {displayPage} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-9 sm:h-8"
                      onClick={() => setPage(Math.max(1, displayPage - 1))}
                      disabled={loading || displayPage <= 1}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-9 sm:h-8"
                      onClick={() =>
                        setPage(Math.min(totalPages, displayPage + 1))
                      }
                      disabled={loading || displayPage >= totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
