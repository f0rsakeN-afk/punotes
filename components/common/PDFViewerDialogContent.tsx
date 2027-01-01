"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ExternalLink, Loader } from "lucide-react";
import { getPreviewUrl } from "@/utils/googleDrive";
import { trackUsageEvent, type UsageTracking } from "@/lib/usageClient";

const IFRAME_LOAD_TIMEOUT_MS = 12000;

interface PDFViewerDialogContentProps {
  url: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tracking?: UsageTracking;
}

function PreviewFrame({
  previewUrl,
  title,
  tracking,
}: {
  previewUrl: string;
  title: string;
  tracking?: UsageTracking;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (loaded || failed) return;
    const timer = setTimeout(() => setFailed(true), IFRAME_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [loaded, failed, attempt]);

  const retry = () => {
    setLoaded(false);
    setFailed(false);
    setAttempt((count) => count + 1);
  };

  return (
    <div className="relative min-h-0 flex-1 bg-background">
      {!loaded && !failed && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background"
          role="status"
          aria-live="polite"
        >
          <Loader
            className="size-5 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
          <span className="text-xs text-muted-foreground">
            Loading preview...
          </span>
        </div>
      )}

      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background p-6 text-center">
          <p className="text-sm font-medium text-foreground">
            Preview couldn&apos;t open here
          </p>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            Your browser may have blocked the in-page preview. Open the file
            directly in a new tab instead.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={retry}>
              Try again
            </Button>
            <Button type="button" size="sm" asChild>
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (tracking) trackUsageEvent("OUTBOUND_OPEN", tracking);
                }}
              >
                Open in new tab
              </a>
            </Button>
          </div>
        </div>
      ) : (
        <iframe
          key={attempt}
          src={previewUrl}
          title={`${title} preview`}
          aria-label={`Document preview: ${title}`}
          className="h-full w-full border-0"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          allow="autoplay"
        />
      )}
    </div>
  );
}

export function PDFViewerDialogContent({
  url,
  title,
  open,
  onOpenChange,
  tracking,
}: PDFViewerDialogContentProps) {
  const previewUrl = getPreviewUrl(url);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex flex-col gap-0 overflow-hidden p-0"
        style={{
          width: "95vw",
          height: "92dvh",
          maxWidth: "none",
          maxHeight: "92dvh",
        }}
      >
        <DialogHeader className="shrink-0 flex-row items-center justify-between border-b border-line px-5 py-3">
          <DialogTitle className="truncate text-sm font-semibold">
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Document preview for {title}
          </DialogDescription>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              if (tracking) trackUsageEvent("OUTBOUND_OPEN", tracking);
            }}
            className="mr-8 flex min-h-9 shrink-0 items-center gap-1.5 rounded-sm text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-0"
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
            Open original
          </a>
        </DialogHeader>

        <PreviewFrame
          previewUrl={previewUrl}
          title={title}
          tracking={tracking}
        />
      </DialogContent>
    </Dialog>
  );
}
