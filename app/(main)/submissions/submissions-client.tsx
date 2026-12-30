"use client";

import { FileText, BookOpen, ScrollText, Clock, CheckCircle, XCircle, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";

interface Submission {
  id: string;
  url: string;
  title: string;
  branch: string;
  semester: string;
  type: "NOTES" | "SYLLABUS" | "PYQ";
  status: "PENDING" | "APPROVED" | "REJECTED";
  description: string | null;
  adminNotes: string | null;
  createdAt: string;
}

interface SubmissionsClientProps {
  initialData: Submission[];
}

const typeIcons = {
  NOTES: FileText,
  SYLLABUS: BookOpen,
  PYQ: ScrollText,
};

const statusConfig = {
  PENDING: {
    label: "Pending Review",
    icon: Clock,
    variant: "warning" as const,
  },
  APPROVED: {
    label: "Approved",
    icon: CheckCircle,
    variant: "success" as const,
  },
  REJECTED: {
    label: "Rejected",
    icon: XCircle,
    variant: "destructive" as const,
  },
};

export default function SubmissionsClient({ initialData }: SubmissionsClientProps) {
  const submissions: Submission[] = initialData.map((s) => ({
    ...s,
    createdAt: new Date(s.createdAt).toISOString(),
  }));

  return (
    <>
      <PageHeader
        title="My Submissions"
        description="Track the status of your shared Google Drive and Docs links."
        className="mb-8"
      />

      {submissions.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-6" aria-hidden="true" />}
          title="No submissions yet"
          description="Share your study materials by submitting a Google Drive or Docs link."
          actionLabel="Share Resources"
          actionHref="/share"
        />
      ) : (
        <div className="space-y-4">
          {submissions.map((submission) => {
            const Icon = typeIcons[submission.type];
            const status = statusConfig[submission.status];
            const StatusIcon = status.icon;

            return (
              <Card key={submission.id} className="py-0 transition-[border-color,box-shadow] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:shadow-sm">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div
                      aria-hidden="true"
                      className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
                    >
                      <Icon className="size-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-heading text-[0.95rem] font-semibold tracking-tight text-foreground">
                            {submission.title}
                          </h3>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {submission.branch} · Semester {submission.semester}
                          </p>
                        </div>
                        <Badge variant={status.variant} className="shrink-0 gap-1 self-start">
                          <StatusIcon className="size-3" aria-hidden="true" />
                          {status.label}
                        </Badge>
                      </div>
                      {submission.description && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {submission.description}
                        </p>
                      )}
                      {submission.adminNotes && (
                        <div className="mb-3 rounded-lg border border-border bg-muted/40 p-3 text-sm">
                          <span className="font-medium">Admin note: </span>
                          <span className="text-muted-foreground">{submission.adminNotes}</span>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          Submitted {new Date(submission.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                        <a
                          href={submission.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-1 rounded-sm text-sm text-primary outline-none transition-colors hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-0"
                        >
                          View Link
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}