export type ResourceType = "NOTES" | "SYLLABUS" | "PYQ";

export const RESOURCE_TYPES: ResourceType[] = ["NOTES", "SYLLABUS", "PYQ"];

export const RESOURCE_TYPE_LABEL: Record<ResourceType, string> = {
  NOTES: "Notes",
  SYLLABUS: "Syllabus",
  PYQ: "Past Questions",
};

export const RESOURCE_TYPE_SINGULAR_LABEL: Record<ResourceType, string> = {
  NOTES: "Note",
  SYLLABUS: "Syllabus",
  PYQ: "Past Question",
};

export const RESOURCE_TYPE_HREF: Record<ResourceType, string> = {
  NOTES: "/pdfs",
  SYLLABUS: "/syllabus",
  PYQ: "/pyqs",
};

/**
 * Normalizes stored file sizes. Older rows store bare numbers ("24") while
 * newer ones include a unit ("37 MB"); always render a consistent "24 MB".
 */
export function formatFileSize(value: string | null | undefined): string {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return "";

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return `${trimmed} MB`;
  }

  const withUnit = trimmed.match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/);
  if (withUnit) {
    return `${withUnit[1]} ${withUnit[2].toUpperCase()}`;
  }

  return trimmed;
}

import { formatDisplayDate } from "@/lib/dates";

export function formatResourceDate(value: string | Date): string {
  return formatDisplayDate(value);
}
