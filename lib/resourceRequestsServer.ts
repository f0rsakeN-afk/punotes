import "server-only";

import prisma from "@/lib/prisma";
import {
  ADMIN_RESOURCE_REQUEST_SELECT,
  serializeAdminResourceRequest,
  serializeAdminResourceRequests,
  type AdminResourceRequestView,
  type DemandSummary,
  type MySemesterOverview,
} from "@/lib/resourceRequests";
import type { UsageEventType } from "@/lib/usageEvents";

const DEMAND_WINDOW_DAYS = 30;
const DEMAND_WINDOW_MS = DEMAND_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export async function getAdminResourceRequests(): Promise<{
  open: AdminResourceRequestView[];
  resolved: AdminResourceRequestView[];
}> {
  const [open, resolved] = await Promise.all([
    prisma.resourceRequest.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: ADMIN_RESOURCE_REQUEST_SELECT,
    }),
    prisma.resourceRequest.findMany({
      where: { status: { in: ["FULFILLED", "DECLINED"] } },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: ADMIN_RESOURCE_REQUEST_SELECT,
    }),
  ]);

  return {
    open: serializeAdminResourceRequests(open),
    resolved: serializeAdminResourceRequests(resolved),
  };
}

export async function serializeAdminResourceRequestById(
  id: string
): Promise<AdminResourceRequestView | null> {
  const row = await prisma.resourceRequest.findUnique({
    where: { id },
    select: ADMIN_RESOURCE_REQUEST_SELECT,
  });
  return row ? serializeAdminResourceRequest(row) : null;
}

export async function getDemandSummary(): Promise<DemandSummary> {
  const since = new Date(Date.now() - DEMAND_WINDOW_MS);

  const [statusGroups, requestGroups, eventGroups, zeroSearchGroups] =
    await Promise.all([
      prisma.resourceRequest.groupBy({
        by: ["status"],
        _count: { id: true },
      }),
      prisma.resourceRequest.groupBy({
        by: ["branch", "semester", "type", "subject"],
        where: { status: "OPEN" },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 8,
      }),
      prisma.usageEvent.groupBy({
        by: ["type"],
        where: { createdAt: { gte: since } },
        _count: { id: true },
      }),
      prisma.usageEvent.groupBy({
        by: ["query"],
        where: {
          type: "SEARCH_ZERO_RESULT",
          query: { not: null },
          createdAt: { gte: since },
        },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 10,
      }),
    ]);

  const requestCounts = { open: 0, fulfilled: 0, declined: 0 };
  for (const group of statusGroups) {
    if (group.status === "OPEN") requestCounts.open = group._count.id;
    if (group.status === "FULFILLED") requestCounts.fulfilled = group._count.id;
    if (group.status === "DECLINED") requestCounts.declined = group._count.id;
  }

  const eventCounts: Record<UsageEventType, number> = {
    SHARE_CLICK: 0,
    COPY_LINK: 0,
    RESOURCE_PREVIEW: 0,
    OUTBOUND_OPEN: 0,
    SEARCH_ZERO_RESULT: 0,
    RESOURCE_REQUEST: 0,
  };
  for (const group of eventGroups) {
    if (group.type in eventCounts) {
      eventCounts[group.type] = group._count.id;
    }
  }

  return {
    windowDays: DEMAND_WINDOW_DAYS,
    requestCounts,
    eventCounts,
    topRequests: requestGroups.map((group) => ({
      branch: group.branch,
      semester: group.semester,
      type: group.type,
      subject: group.subject,
      count: group._count.id,
    })),
    topZeroResultSearches: zeroSearchGroups
      .filter(
        (group): group is typeof group & { query: string } =>
          typeof group.query === "string" && group.query.length > 0
      )
      .map((group) => ({ query: group.query, count: group._count.id })),
  };
}

export async function getMySemesterOverview(preference: {
  branch: string;
  semester: string;
}): Promise<MySemesterOverview> {
  const where = {
    branch: preference.branch,
    semester: preference.semester,
  };
  const [notes, syllabus, pyqs, latestNotes] = await Promise.all([
    prisma.notes.count({ where }),
    prisma.syllabus.count({ where }),
    prisma.pYQ.count({ where }),
    prisma.notes.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        name: true,
        subject: true,
        fileSize: true,
        createdAt: true,
      },
    }),
  ]);
  return {
    branch: preference.branch,
    semester: preference.semester,
    counts: { notes, syllabus, pyqs },
    latestNotes: latestNotes.map((note) => ({
      id: note.id,
      name: note.name,
      subject: note.subject,
      fileSize: note.fileSize,
      createdAt: note.createdAt.toISOString(),
    })),
  };
}
