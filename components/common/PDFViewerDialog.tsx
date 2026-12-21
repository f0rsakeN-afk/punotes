"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Eye, ExternalLink, Loader } from "lucide-react";
import { getPreviewUrl, getFileId } from "@/utils/googleDrive";

interface PDFViewerDialogProps {
  url: string;
  title: string;
  buttonClassName?: string;
}

export function PDFViewerDialog({ url, title, buttonClassName }: PDFViewerDialogProps) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const fileId = getFileId(url);
  const previewUrl = getPreviewUrl(url);

  // Auto-open if URL already has this file's preview param
  useEffect(() => {
    if (fileId && searchParams.get("preview") === fileId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(true);
    }
  }, [fileId, searchParams]);

  const handleOpen = () => {
    setLoaded(false);
    setOpen(true);
    if (fileId) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("preview", fileId);
      router.push(`${pathname}?${params.toString()}`);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen && fileId) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("preview");
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    }
  };

  return (
    <>
      <Button size="sm" className={buttonClassName} onClick={handleOpen}>
        <Eye data-icon="inline-start" className="size-3.5" />
        View
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="flex flex-col gap-0 overflow-hidden p-0"
          style={{ width: "95vw", height: "92vh", maxWidth: "none" }}
        >
          <DialogHeader className="shrink-0 flex-row items-center justify-between border-b border-line px-5 py-3">
            <DialogTitle className="truncate text-sm font-semibold">{title}</DialogTitle>
            <DialogDescription className="sr-only">
              PDF preview for {title}
            </DialogDescription>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="mr-8 flex shrink-0 items-center gap-1.5 rounded-sm text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <ExternalLink className="size-3.5" />
              Open in Drive
            </a>
          </DialogHeader>

          <div className="relative min-h-0 flex-1">
            {!loaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-background">
                <Loader className="size-5 animate-spin text-muted-foreground" />
              </div>
            )}
            <iframe
              src={previewUrl}
              title={`${title} preview`}
              aria-label={`PDF preview: ${title}`}
              className="h-full w-full border-0"
              onLoad={() => setLoaded(true)}
              allow="autoplay"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
