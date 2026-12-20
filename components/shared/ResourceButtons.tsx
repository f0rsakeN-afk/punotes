"use client";

import * as React from "react";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Check, Link2, Share2, Star } from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuthUser } from "@/components/shared/AuthProvider";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFavorites } from "@/hooks/useFavorites";

const ShareQRDialog = dynamic(
  () =>
    import("@/components/common/ShareQRDialog").then((m) => m.ShareQRDialog),
  { ssr: false, loading: () => null }
);

type ResourceType = "NOTES" | "SYLLABUS" | "PYQ";

/** Star toggle shared by every resource card. */
export function FavoriteButton({
  itemId,
  type,
  requireAuth = false,
}: {
  itemId: string;
  type: ResourceType;
  requireAuth?: boolean;
}) {
  const user = useAuthUser();
  const { toggleFavorite, isFavorited } = useFavorites();
  const [loading, setLoading] = useState(false);
  const favorited = isFavorited(type, itemId);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (requireAuth && !user) {
      toast.error("Sign in to save favorites");
      return;
    }

    setLoading(true);
    try {
      await toggleFavorite(type, itemId);
    } catch {
      toast.error("Failed to update favorite");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={handleClick}
      disabled={loading}
      aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={favorited}
      title={favorited ? "Remove from favorites" : "Add to favorites"}
      className={cn(
        "text-muted-foreground",
        favorited &&
          "border-primary/50 bg-primary/10 text-primary hover:bg-primary/15"
      )}
    >
      <Star className={cn("size-3.5", favorited && "fill-current")} />
    </Button>
  );
}

/** Copy the raw resource URL to the clipboard. */
export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={handleCopy}
      title={copied ? "Copied" : "Copy link"}
      aria-label={copied ? "Link copied" : "Copy link"}
      className="text-muted-foreground"
    >
      {copied ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
    </Button>
  );
}

/** Open the QR / social share dialog for a resource. */
export function ShareButton({ url, title }: { url: string; title: string }) {
  const [qrOpen, setQrOpen] = useState(false);
  const [qrMounted, setQrMounted] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setQrMounted(true);
          setQrOpen(true);
        }}
        title="Share"
        aria-label="Share"
        className="text-muted-foreground"
      >
        <Share2 className="size-3.5" />
      </Button>
      {qrMounted && (
        <ShareQRDialog
          url={url}
          title={title}
          open={qrOpen}
          onOpenChange={setQrOpen}
        />
      )}
    </>
  );
}
