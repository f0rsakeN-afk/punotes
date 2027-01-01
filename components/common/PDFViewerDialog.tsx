"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Eye, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  canPreviewInDialog,
  getPreviewUrl,
  getFileId,
} from "@/utils/googleDrive";
import { trackUsageEvent, type UsageTracking } from "@/lib/usageClient";

const PDFViewerDialogContent = dynamic(
  () =>
    import("./PDFViewerDialogContent").then(
      (mod) => mod.PDFViewerDialogContent
    ),
  { ssr: false, loading: () => null }
);

interface PDFViewerDialogProps {
  url: string;
  title: string;
  buttonClassName?: string;
  tracking?: UsageTracking;
}

export function PDFViewerDialog({
  url,
  title,
  buttonClassName,
  tracking,
}: PDFViewerDialogProps) {
  // Drive files mirror the open state into `?preview=<fileId>` so the preview
  // can be linked to and closed with the browser back button. Other URLs keep
  // a local open flag.
  const [localOpen, setLocalOpen] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const fileId = getFileId(url);
  const previewUrl = getPreviewUrl(url);
  const canEmbed = canPreviewInDialog(url);
  const queryOpen = fileId !== null && searchParams.get("preview") === fileId;
  const open = fileId !== null ? queryOpen : localOpen;
  const [contentMounted, setContentMounted] = useState(open);

  const handleOpen = useCallback(() => {
    if (tracking) trackUsageEvent("RESOURCE_PREVIEW", tracking);
    setContentMounted(true);
    if (fileId) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("preview", fileId);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    } else {
      setLocalOpen(true);
    }
  }, [tracking, fileId, searchParams, router, pathname]);

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (isOpen) return;
      if (fileId) {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("preview");
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, {
          scroll: false,
        });
      } else {
        setLocalOpen(false);
      }
    },
    [fileId, searchParams, router, pathname]
  );

  if (!canEmbed) {
    return (
      <Button
        type="button"
        size="sm"
        className={cn("h-9 sm:h-8", buttonClassName)}
        asChild
      >
        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${title} in a new tab`}
          title="Opens in a new tab"
          onClick={() => {
            if (tracking) trackUsageEvent("RESOURCE_PREVIEW", tracking);
          }}
        >
          <ExternalLink
            data-icon="inline-start"
            className="size-3.5"
            aria-hidden="true"
          />
          View
        </a>
      </Button>
    );
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        className={cn("h-9 sm:h-8", buttonClassName)}
        onClick={handleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Eye
          data-icon="inline-start"
          className="size-3.5"
          aria-hidden="true"
        />
        View
      </Button>

      {contentMounted || open ? (
        <PDFViewerDialogContent
          url={url}
          title={title}
          open={open}
          onOpenChange={handleOpenChange}
          tracking={tracking}
        />
      ) : null}
    </>
  );
}
