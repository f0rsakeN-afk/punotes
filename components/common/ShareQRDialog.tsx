"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Link2, Check, MessageCircle, Mail } from "lucide-react";
import type { ComponentType } from "react";
import { copyTextToClipboard } from "@/lib/clipboard";
import { trackUsageEvent, type UsageTracking } from "@/lib/usageClient";
import { showErrorToast } from "@/lib/toastClient";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

interface ShareQRDialogProps {
  url: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tracking?: UsageTracking;
}

export function ShareQRDialog({ url, title, open, onOpenChange, tracking }: ShareQRDialogProps) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = useSyncExternalStore(
    () => () => {},
    () =>
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function",
    () => false
  );
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qrId = useId();

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
    };
  }, []);

  const socials = useMemo(() => {
    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(title);
    return [
      {
        name: "WhatsApp",
        icon: MessageCircle,
        href: `https://wa.me/?text=${encodedTitle}%0A%0A${encodedUrl}`,
      },
      {
        name: "Facebook",
        icon: FacebookIcon as ComponentType<{ className?: string }>,
        href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      },
      {
        name: "X",
        icon: XIcon as ComponentType<{ className?: string }>,
        href: `https://x.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      },
      {
        name: "Email",
        icon: Mail,
        href: `mailto:?subject=${encodedTitle}&body=${encodedUrl}`,
      },
    ];
  }, [url, title]);

  const handleCopy = useCallback(async () => {
    const ok = await copyTextToClipboard(url);
    if (!ok) {
      showErrorToast("Couldn't copy link. Please copy it manually.");
      return;
    }
    setCopied(true);
    if (tracking) trackUsageEvent("COPY_LINK", tracking);
    if (resetTimerRef.current !== null) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      resetTimerRef.current = null;
      setCopied(false);
    }, 2000);
  }, [url, tracking]);

  const handleNativeShare = useCallback(async () => {
    try {
      await navigator.share({ title, url });
      if (tracking) trackUsageEvent("OUTBOUND_OPEN", tracking);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      showErrorToast("Couldn't open the share sheet.");
    }
  }, [title, url, tracking]);

  const handleDownload = useCallback(() => {
    const svg = document.getElementById(qrId);
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      showErrorToast("Couldn't download QR code");
      return;
    }
    const img = new Image();
    img.onload = () => {
      canvas.width = 300;
      canvas.height = 300;
      ctx.drawImage(img, 0, 0, 300, 300);
      const pngUrl = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `${title.replace(/[^\w\s-]/g, "").replace(/\s+/g, "-").toLowerCase() || "qr"}-qr.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
    };
    img.onerror = () => showErrorToast("Couldn't download QR code");
    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  }, [qrId, title]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-sm">
        <DialogTitle className="px-6 pt-6 text-center font-heading text-base font-semibold">
          Share this resource
        </DialogTitle>
        <DialogDescription className="px-6 pt-1 text-center text-xs text-muted-foreground">
          <span className="block break-words">{title}</span>
        </DialogDescription>
        <div className="p-6 pt-4 text-center">

          {/* QR Code */}
          <div className="mx-auto mb-4 w-fit rounded-xl border border-border bg-white p-4">
            <QRCodeSVG
              id={qrId}
              value={url}
              size={180}
              level="M"
              includeMargin={false}
              fgColor="#000000"
              bgColor="#ffffff"
            />
          </div>

          {/* Social Share Options */}
          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {socials.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (tracking) trackUsageEvent("OUTBOUND_OPEN", tracking);
                }}
                className="flex min-h-11 flex-col items-center justify-center gap-1.5 rounded-lg border border-transparent p-2.5 text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <social.icon className="size-4" aria-hidden="true" />
                <span className="text-xs font-medium">{social.name}</span>
              </a>
            ))}
          </div>

          {canNativeShare ? (
            <Button
              variant="outline"
              className="mb-2 h-11 w-full sm:h-10"
              onClick={handleNativeShare}
            >
              <Link2 aria-hidden="true" />
              Share via device
            </Button>
          ) : null}

          {/* Copy & Download */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-11 flex-1 sm:h-10"
              onClick={handleCopy}
            >
              {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
              {copied ? "Copied!" : "Copy Link"}
            </Button>
            <Button
              variant="outline"
              className="h-11 flex-1 sm:h-10"
              onClick={handleDownload}
            >
              <Download aria-hidden="true" />
              QR Code
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
