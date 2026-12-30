import "server-only";

import prisma from "@/lib/prisma";
import type { PublicLinkType, LinkStatus } from "@/app/generated/prisma/enums";
import {
  getPublicUserProfilesByStackIds,
  getPublicUserProfile,
} from "@/lib/userProfiles";
import type { PublicUserProfile } from "@/lib/userProfile";

const MAX_PUBLIC_RESOURCE_ID_LENGTH = 128;
const PUBLIC_LINK_TYPES: readonly PublicLinkType[] = [
  "NOTES",
  "SYLLABUS",
  "PYQ",
];

function publicResourceKey(type: PublicLinkType, id: string): string {
  return `${type}:${id}`;
}

function validResourceIds(ids: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(
      ids.filter(
        (id): id is string =>
          typeof id === "string" &&
          id.trim().length > 0 &&
          id.length <= MAX_PUBLIC_RESOURCE_ID_LENGTH
      )
    )
  );
}

async function getContributorsByResourceType(
  type: PublicLinkType,
  ids: string[]
): Promise<Map<string, PublicUserProfile>> {
  const result = new Map<string, PublicUserProfile>();
  if (ids.length === 0) return result;

  const links = await prisma.publicLink.findMany({
    where: {
      type,
      status: "APPROVED",
      publishedId: { in: ids },
      submittedBy: { not: null },
    },
    select: { publishedId: true, submittedBy: true },
    orderBy: { updatedAt: "desc" },
  });

  const submitterByResource = new Map<string, string>();
  for (const link of links) {
    if (!link.publishedId || !link.submittedBy) continue;
    if (!submitterByResource.has(link.publishedId)) {
      submitterByResource.set(link.publishedId, link.submittedBy);
    }
  }
  if (submitterByResource.size === 0) return result;

  const profiles = await getPublicUserProfilesByStackIds(
    Array.from(submitterByResource.values())
  );
  for (const [resourceId, stackId] of submitterByResource) {
    const profile = profiles.get(stackId);
    if (profile) result.set(publicResourceKey(type, resourceId), profile);
  }
  return result;
}

/**
 * Resolve public contributor profiles for mixed resource types in one pass.
 * Keys are internal (`TYPE:id`) and caller payloads receive only the safe
 * `PublicUserProfile` object.
 */
async function getPublicContributorsForResources(
  resources: Array<{ type: PublicLinkType; id: string }>
): Promise<Map<string, PublicUserProfile>> {
  const grouped: Record<PublicLinkType, string[]> = {
    NOTES: [],
    SYLLABUS: [],
    PYQ: [],
  };
  for (const resource of resources) {
    if (PUBLIC_LINK_TYPES.includes(resource.type)) {
      grouped[resource.type].push(resource.id);
    }
  }

  const entries = await Promise.all(
    PUBLIC_LINK_TYPES.map(async (type) => {
      const ids = validResourceIds(grouped[type]);
      const map = await getContributorsByResourceType(type, ids);
      return [type, map] as const;
    })
  );

  const result = new Map<string, PublicUserProfile>();
  for (const [, map] of entries) {
    for (const [key, profile] of map) result.set(key, profile);
  }
  return result;
}

/**
 * Attach safe public contributor attribution to a single resource type.
 * Rows can come straight from Prisma or from Redis-cached base rows; only
 * `id` is needed for the lookup and the returned object receives a safe
 * `contributor` summary (never Stack IDs or emails).
 */
export async function attachPublicContributors<
  T extends { id: string },
  K extends PublicLinkType,
>(
  type: K,
  rows: T[]
): Promise<Array<T & { contributor: PublicUserProfile | null }>> {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const ids = validResourceIds(rows.map((row) => row.id));
  const profiles = await getContributorsByResourceType(type, ids);
  return rows.map((row) => ({
    ...row,
    contributor:
      profiles.get(publicResourceKey(type, row.id)) ?? null,
  }));
}

/**
 * Attach safe public contributor attribution to mixed search results.
 */
export async function attachPublicContributorsToResults<
  T extends { id: string; type: PublicLinkType },
>(rows: T[]): Promise<Array<T & { contributor: PublicUserProfile | null }>> {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const profiles = await getPublicContributorsForResources(
    rows.map((row) => ({ id: row.id, type: row.type }))
  );
  return rows.map((row) => ({
    ...row,
    contributor:
      profiles.get(publicResourceKey(row.type, row.id)) ?? null,
  }));
}

export const ADMIN_PUBLIC_LINK_SELECT = {
  id: true,
  url: true,
  branch: true,
  semester: true,
  type: true,
  subject: true,
  year: true,
  fileSize: true,
  status: true,
  submittedBy: true,
  title: true,
  description: true,
  adminNotes: true,
  publishedId: true,
  publishedAt: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface AdminPublicLinkRow {
  id: string;
  url: string;
  branch: string;
  semester: string;
  type: PublicLinkType;
  subject: string | null;
  year: string | null;
  fileSize: string | null;
  status: LinkStatus;
  submittedBy: string | null;
  title: string;
  description: string | null;
  adminNotes: string | null;
  publishedId: string | null;
  publishedAt: Date | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminPublicLinkView {
  id: string;
  url: string;
  branch: string;
  semester: string;
  type: PublicLinkType;
  subject: string | null;
  year: string | null;
  fileSize: string | null;
  status: LinkStatus;
  title: string;
  description: string | null;
  adminNotes: string | null;
  publishedId: string | null;
  publishedAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  submitter: PublicUserProfile | null;
}

function serializeLink(
  link: AdminPublicLinkRow,
  submitter: PublicUserProfile | null
): AdminPublicLinkView {
  // Explicit allow-list: never forward submitterEmail, submittedBy (Stack ID),
  // reviewedBy (Prisma User ID), or any other internal field to the client.
  return {
    id: link.id,
    url: link.url,
    branch: link.branch,
    semester: link.semester,
    type: link.type,
    subject: link.subject,
    year: link.year,
    fileSize: link.fileSize,
    status: link.status,
    title: link.title,
    description: link.description,
    adminNotes: link.adminNotes,
    publishedId: link.publishedId,
    publishedAt: link.publishedAt ? link.publishedAt.toISOString() : null,
    reviewedAt: link.reviewedAt ? link.reviewedAt.toISOString() : null,
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
    submitter,
  };
}

async function profilesByStackId(
  links: AdminPublicLinkRow[]
): Promise<Map<string, PublicUserProfile>> {
  return getPublicUserProfilesByStackIds(links.map((link) => link.submittedBy));
}

export async function serializeAdminPublicLinks(
  links: AdminPublicLinkRow[]
): Promise<AdminPublicLinkView[]> {
  const profiles = await profilesByStackId(links);
  return links.map((link) =>
    serializeLink(
      link,
      link.submittedBy ? profiles.get(link.submittedBy) ?? null : null
    )
  );
}

export async function serializeAdminPublicLink(
  link: AdminPublicLinkRow
): Promise<AdminPublicLinkView> {
  const submitter = link.submittedBy
    ? await getPublicUserProfile(link.submittedBy)
    : null;
  return serializeLink(link, submitter);
}

export const PUBLIC_SUBMISSION_SELECT = {
  id: true,
  url: true,
  branch: true,
  semester: true,
  type: true,
  subject: true,
  year: true,
  fileSize: true,
  status: true,
  title: true,
  description: true,
  adminNotes: true,
  publishedId: true,
  publishedAt: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;
