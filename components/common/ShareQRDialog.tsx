"use client";

import { useEffect, useId, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "react-hot-toast";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Link2, Check, MessageCircle, Mail } from "lucide-react";
import type { ComponentType } from "react";
import { copyTextToClipboard } from "@/lib/clipboard";
import { trackUsageEvent, type UsageTracking } from "@/lib/usageClient";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function TwitterIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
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

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const socials = [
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
      name: "Twitter",
      icon: TwitterIcon as ComponentType<{ className?: string }>,
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
    },
    {
      name: "Email",
      icon: Mail,
      href: `mailto:?subject=${encodedTitle}&body=${encodedUrl}`,
    },
  ];

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(url);
    if (!ok) {
      toast.error("Couldn't copy link. Please copy it manually.");
      return;
    }
    setCopied(true);
    if (tracking) trackUsageEvent("COPY_LINK", tracking);
    if (resetTimerRef.current !== null) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      resetTimerRef.current = null;
      setCopied(false);
    }, 2000);
  };

  const handleDownload = () => {
    const svg = document.getElementById(qrId);
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      toast.error("Couldn't download QR code");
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
    img.onerror = () => toast.error("Couldn't download QR code");
    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-sm">
        <DialogTitle className="sr-only">Share {title}</DialogTitle>
        <DialogDescription className="sr-only">Share this resource via QR code or social links</DialogDescription>
        <div className="p-6 text-center">
          <h2 className="mb-1 font-heading text-base font-semibold">
            Share this resource
          </h2>
          <p className="mb-4 truncate text-xs text-muted-foreground">{title}</p>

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

          {/* Copy & Download */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleCopy}
            >
              {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
              {copied ? "Copied!" : "Copy Link"}
            </Button>
            <Button
              variant="outline"
              className="flex-1"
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
