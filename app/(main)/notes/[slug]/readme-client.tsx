import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  FileText,
  User,
} from "lucide-react";

import { AdSlot } from "@/components/ads/AdSlot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { formatDisplayDate } from "@/lib/dates";
import type { ReadmeRecord } from "@/lib/readme";
import MarkdownRenderer from "./markdown-renderer";
import { RefreshButton } from "./refresh-button";

export default function ReadmeClient({
  readme,
  loadError,
}: {
  readme: ReadmeRecord | null;
  loadError: boolean;
}) {
  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={<AlertCircle className="size-6 text-destructive" aria-hidden="true" />}
          title="Failed to load note content"
          description="Check your connection and try again."
          action={<RefreshButton />}
        />
      </div>
    );
  }

  if (!readme) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={<FileText className="size-6" aria-hidden="true" />}
          title="Note not found"
          description="The requested note could not be found or has been removed."
          actionLabel="Browse Notes"
          actionHref="/pdfs"
        />
      </div>
    );
  }

  const isEmptyContent = !readme.content || readme.content.trim().length === 0;

  if (isEmptyContent) {
    return (
      <>
        <Button
          variant="ghost"
          size="sm"
          className="mb-6 h-9 gap-2 text-muted-foreground hover:text-primary sm:h-8"
          asChild
        >
          <Link href="/pdfs">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Notes
          </Link>
        </Button>
        <div className="mx-auto max-w-2xl">
          <EmptyState
            icon={<FileText className="size-6" aria-hidden="true" />}
            title="No content available"
            description="This note has no content yet. Please check back later or browse other notes."
            actionLabel="Browse Notes"
            actionHref="/pdfs"
          />
        </div>
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <Button
        variant="ghost"
        size="sm"
        className="mb-6 h-9 gap-2 text-muted-foreground hover:text-primary sm:h-8"
        asChild
      >
        <Link href="/pdfs">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Notes
        </Link>
      </Button>

      <div className="mb-10 space-y-4">
        {readme.branch || readme.semester ? (
          <div className="flex flex-wrap gap-2">
            {readme.branch ? (
              <Badge
                variant="outline"
                className="border-primary/20 bg-primary/10 text-primary"
              >
                {readme.branch}
              </Badge>
            ) : null}
            {readme.semester ? (
              <Badge variant="outline">Semester {readme.semester}</Badge>
            ) : null}
          </div>
        ) : null}

        <PageHeader title={readme.title} />

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-line py-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <User className="size-4" aria-hidden="true" />
            <span>Community-contributed</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="size-4" aria-hidden="true" />
<span>{formatDisplayDate(readme.createdAt)}</span>
          </div>
        </div>
      </div>

      <Card className="py-0">
        <CardContent className="p-6 sm:p-8">
          <div className="prose max-w-none">
            <MarkdownRenderer content={readme.content} />
          </div>
        </CardContent>
      </Card>

      <AdSlot placement="article" />

      <div className="mt-8 border-t border-line pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          Found an error?{" "}
          <Link
            href="/feedback"
            className="rounded-sm font-medium text-foreground underline underline-offset-2 transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            Send feedback
          </Link>{" "}
          or{" "}
          <a
            href="https://github.com/f0rsakeN-afk/punotes"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm font-medium text-foreground underline underline-offset-2 transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            contribute on GitHub
          </a>
          .
        </p>
      </div>
    </div>
  );
}
