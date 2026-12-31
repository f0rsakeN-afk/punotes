import type {
  PublicLinkType,
  ResourceRequestStatus,
} from "@/app/generated/prisma/enums";
import {
  normalizeAcademicBranch,
  normalizeAcademicSemester,
} from "@/lib/academicOptions";
import {
  resourceRequestSchema,
  resourceRequestTypeSchema,
} from "@/schema/resourceRequest";

export const RESOURCE_REQUEST_STATUSES = [
  "OPEN",
  "FULFILLED",
  "DECLINED",
] as const satisfies readonly ResourceRequestStatus[];

export function isResourceRequestStatus(
  value: unknown
): value is ResourceRequestStatus {
  return (
    typeof value === "string" &&
    (RESOURCE_REQUEST_STATUSES as readonly string[]).includes(value)
  );
}

export const ADMIN_RESOURCE_REQUEST_SELECT = {
  id: true,
  branch: true,
  semester: true,
  type: true,
  subject: true,
  note: true,
  status: true,
  resolutionNote: true,
  resolvedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface AdminResourceRequestRow {
  id: string;
  branch: string;
  semester: string;
  type: PublicLinkType;
  subject: string | null;
  note: string | null;
  status: ResourceRequestStatus;
  resolutionNote: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminResourceRequestView {
  id: string;
  branch: string;
  semester: string;
  type: PublicLinkType;
  subject: string | null;
  note: string | null;
  status: ResourceRequestStatus;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function toIsoDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Explicit allow-list. Requester Prisma/Stack IDs, admin IDs, and any future
 * internal columns are never forwarded to admin clients.
 */
export function serializeAdminResourceRequest(
  row: AdminResourceRequestRow
): AdminResourceRequestView {
  return {
    id: row.id,
    branch: String(row.branch).slice(0, 100),
    semester: String(row.semester).slice(0, 20),
    type: row.type,
    subject: row.subject ? String(row.subject).slice(0, 100) : null,
    note: row.note ? String(row.note).slice(0, 500) : null,
    status: row.status,
    resolutionNote: row.resolutionNote
      ? String(row.resolutionNote).slice(0, 500)
      : null,
    resolvedAt: toIsoDate(row.resolvedAt),
    createdAt: toIsoDate(row.createdAt) ?? new Date(0).toISOString(),
    updatedAt: toIsoDate(row.updatedAt) ?? new Date(0).toISOString(),
  };
}

export function serializeAdminResourceRequests(
  rows: AdminResourceRequestRow[]
): AdminResourceRequestView[] {
  return rows.map(serializeAdminResourceRequest);
}

/**
 * Sanitize query-string prefill values for the public request form.
 * Invalid selections are dropped rather than surfaced as validation errors.
 */
export interface ResourceRequestPrefill {
  branch?: string;
  semester?: string;
  type?: PublicLinkType;
  subject?: string;
}

export function parseResourceRequestPrefill(params: {
  branch?: string | string[];
  semester?: string | string[];
  type?: string | string[];
  subject?: string | string[];
}): ResourceRequestPrefill {
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  const branch = normalizeAcademicBranch(first(params.branch));
  const semester = normalizeAcademicSemester(first(params.semester));
  const parsedType = resourceRequestTypeSchema.safeParse(first(params.type));
  const rawSubject = first(params.subject);
  const subject =
    typeof rawSubject === "string"
      ? rawSubject
          .replace(/[<>]|[\u0000-\u001f\u007f]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 100) || undefined
      : undefined;
  return {
    ...(branch ? { branch } : {}),
    ...(semester ? { semester } : {}),
    ...(parsedType.success ? { type: parsedType.data } : {}),
    ...(subject ? { subject } : {}),
  };
}

export function isSafeResourceRequestPayload(value: unknown): boolean {
  return resourceRequestSchema.safeParse(value).success;
}

export interface DemandSummary {
  windowDays: number;
  requestCounts: {
    open: number;
    fulfilled: number;
    declined: number;
  };
  eventCounts: Record<
    | "SHARE_CLICK"
    | "COPY_LINK"
    | "RESOURCE_PREVIEW"
    | "OUTBOUND_OPEN"
    | "SEARCH_ZERO_RESULT"
    | "RESOURCE_REQUEST",
    number
  >;
  topRequests: Array<{
    branch: string;
    semester: string;
    type: PublicLinkType;
    subject: string | null;
    count: number;
  }>;
  topZeroResultSearches: Array<{ query: string; count: number }>;
}

export interface MySemesterOverview {
  branch: string;
  semester: string;
  counts: { notes: number; syllabus: number; pyqs: number };
  latestNotes: Array<{
    id: string;
    name: string;
    subject: string;
    fileSize: string;
    createdAt: string;
  }>;
}
