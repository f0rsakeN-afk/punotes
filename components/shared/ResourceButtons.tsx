"use client";

import * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Link2, Share2, Star } from "lucide-react";
import { useAuth } from "@/components/shared/AuthProvider";

import { Button } from "@/components/ui/button";
import { copyTextToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { useFavorites } from "@/hooks/useFavorites";
import { trackUsageEvent, type UsageTracking } from "@/lib/usageClient";
import { showErrorToast } from "@/lib/toastClient";

const ShareQRDialog = dynamic(
  () =>
    import("@/components/common/ShareQRDialog").then((m) => m.ShareQRDialog),
  { ssr: false, loading: () => null }
);

type ResourceType = "NOTES" | "SYLLABUS" | "PYQ";

/** Star toggle shared by every resource card. */
export const FavoriteButton = React.memo(function FavoriteButton({
  itemId,
  type,
}: {
  itemId: string;
  type: ResourceType;
}) {
  const { user, isLoading: authLoading } = useAuth();
  const { toggleFavorite, isFavorited } = useFavorites();
  const [loading, setLoading] = useState(false);
  const favorited = isFavorited(type, itemId);

  const handleClick = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (authLoading || loading) return;

      if (!user) {
        showErrorToast("Sign in to save favorites");
        return;
      }

      setLoading(true);
      try {
        await toggleFavorite(type, itemId);
      } catch {
        showErrorToast("Failed to update favorite");
      } finally {
        setLoading(false);
      }
    },
    [authLoading, loading, user, toggleFavorite, type, itemId]
  );

  const label = authLoading
    ? "Checking favorites access"
    : favorited
      ? "Remove from favorites"
      : "Add to favorites";

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={handleClick}
      disabled={loading || authLoading}
      aria-busy={authLoading || loading}
      aria-label={label}
      aria-pressed={favorited}
      title={label}
      className={cn(
        "size-9 text-muted-foreground sm:size-8",
        favorited &&
          "border-primary/50 bg-primary/10 text-primary hover:bg-primary/15"
      )}
    >
      <Star
        className={cn("size-3.5", favorited && "fill-current")}
        aria-hidden="true"
      />
    </Button>
  );
});

/** Copy the raw resource URL to the clipboard. */
export const CopyLinkButton = React.memo(function CopyLinkButton({
  url,
  tracking,
}: {
  url: string;
  tracking?: UsageTracking;
}) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
    };
  }, []);

  const handleCopy = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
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
    },
    [url, tracking]
  );

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={handleCopy}
      title={copied ? "Copied" : "Copy link"}
      aria-label={copied ? "Link copied" : "Copy link"}
      className="size-9 text-muted-foreground sm:size-8"
    >
      {copied ? (
        <Check className="size-3.5" aria-hidden="true" />
      ) : (
        <Link2 className="size-3.5" aria-hidden="true" />
      )}
    </Button>
  );
});

/** Open the QR / social share dialog for a resource. */
export const ShareButton = React.memo(function ShareButton({
  url,
  title,
  tracking,
}: {
  url: string;
  title: string;
  tracking?: UsageTracking;
}) {
  const [qrOpen, setQrOpen] = useState(false);
  const [qrMounted, setQrMounted] = useState(false);

  const handleOpen = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setQrMounted(true);
      setQrOpen(true);
      if (tracking) trackUsageEvent("SHARE_CLICK", tracking);
    },
    [tracking]
  );

  const handleOpenChange = useCallback((open: boolean) => {
    setQrOpen(open);
  }, []);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={handleOpen}
        title="Share"
        aria-label="Share"
        className="size-9 text-muted-foreground sm:size-8"
      >
        <Share2 className="size-3.5" aria-hidden="true" />
      </Button>
      {qrMounted && (
        <ShareQRDialog
          url={url}
          title={title}
          open={qrOpen}
          onOpenChange={handleOpenChange}
          tracking={tracking}
        />
      )}
    </>
  );
});
