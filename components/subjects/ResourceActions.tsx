"use client";

import { Suspense, useState } from "react";
import { Download, Eye } from "lucide-react";

import { AuthGateDialog } from "@/components/common/AuthGateDialog";
import { PDFViewerDialog } from "@/components/common/PDFViewerDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/shared/AuthProvider";
import { CopyLinkButton, ShareButton } from "@/components/shared/ResourceButtons";
import { getDownloadUrl } from "@/utils/googleDrive";
import { trackUsageEvent, type UsageTracking } from "@/lib/usageClient";

function ViewButtonFallback() {
  return (
    <Button
      type="button"
      size="sm"
      className="pointer-events-none h-9 sm:h-8"
      aria-hidden="true"
      tabIndex={-1}
    >
      <Eye data-icon="inline-start" className="size-3.5" aria-hidden="true" />
      View
    </Button>
  );
}

/**
 * Direct actions for semester-wide resources (PYQs, syllabus). These are
 * publicly actionable, matching the existing /pyqs and /syllabus pages.
 */
export function PdfResourceActions({
  url,
  title,
  tracking,
}: {
  url: string;
  title: string;
  tracking: UsageTracking;
}) {
  return (
    <>
      <Suspense fallback={<ViewButtonFallback />}>
        <PDFViewerDialog url={url} title={title} tracking={tracking} />
      </Suspense>
      <Button
        variant="outline"
        size="sm"
        className="h-9 sm:h-8"
        asChild
      >
        <a
          href={getDownloadUrl(url)}
          target="_blank"
          rel="noopener noreferrer"
          download
          onClick={() => trackUsageEvent("OUTBOUND_OPEN", tracking)}
        >
          Download
        </a>
      </Button>
      <CopyLinkButton url={url} tracking={tracking} />
      <ShareButton url={url} title={title} tracking={tracking} />
    </>
  );
}

/**
 * Notes remain behind AuthGateDialog for signed-out visitors, mirroring the
 * notes listing experience. `PDFViewerDialog` uses `useSearchParams`, so it
 * is wrapped in a local Suspense boundary.
 */
export function NoteResourceActions({
  url,
  title,
  tracking,
}: {
  url: string;
  title: string;
  tracking: UsageTracking;
}) {
  const { user, isLoading: authLoading } = useAuth();
  const [authGateOpen, setAuthGateOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span className="h-9 w-16 animate-pulse rounded-lg bg-muted sm:h-8" />
        <span className="h-9 w-24 animate-pulse rounded-lg bg-muted sm:h-8" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthGateDialog
          open={authGateOpen}
          onOpenChange={setAuthGateOpen}
          resourceLabel="notes"
        />
        <Button
          type="button"
          size="sm"
          className="h-9 gap-1.5 sm:h-8"
          onClick={() => setAuthGateOpen(true)}
        >
          <Eye className="size-3.5" aria-hidden="true" />
          View
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 sm:h-8"
          onClick={() => setAuthGateOpen(true)}
        >
          <Download className="size-3.5" aria-hidden="true" />
          Download
        </Button>
      </>
    );
  }

  return <PdfResourceActions url={url} title={title} tracking={tracking} />;
}
