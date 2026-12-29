"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";

const subtitles = [
  "Foundation",
  "Foundation",
  "Core",
  "Core",
  "Advanced",
  "Advanced",
  "Specialization",
  "Specialization",
];

export default function BranchPage() {
  const { branch } = useParams<{ branch: string }>();
  const decoded = decodeURIComponent(branch);
  const formatted = decoded
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const semesters = Array.from({ length: 8 }, (_, i) => i + 1);

  return (
    <>
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/pdfs">Notes</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{formatted}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PageHeader
        eyebrow={formatted}
        title="Select Semester"
        description="Pick your semester to access notes, past questions, and resources."
        className="mb-8"
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {semesters.map((sem, i) => (
          <Link
            key={sem}
            href={`/pdfs/${branch}/${sem}`}
            className="group flex min-h-32 flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-xs transition-[background-color,border-color,box-shadow] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:bg-muted/30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-36 sm:p-5"
          >
            <div className="flex items-start justify-between">
              <span className="font-heading text-2xl leading-none font-semibold tracking-tight text-muted-foreground/30 tabular-nums transition-colors group-hover:text-primary/40">
                {String(sem).padStart(2, "0")}
              </span>
              <ArrowRight className="mt-0.5 size-4 text-muted-foreground/50 transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {subtitles[i]}
              </p>
              <p className="mt-1 font-heading text-[0.95rem] font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                Semester {sem}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
