"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { getAdSenseClient, getAdSenseSlot } from "@/lib/ads";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export type AdPlacement = "home" | "listing" | "article";

interface AdSlotProps {
  placement: AdPlacement;
  className?: string;
}

/**
 * A manual Google AdSense unit. Renders nothing unless the matching
 * NEXT_PUBLIC_ADSENSE_SLOT_* env var is configured, so empty placeholder ad
 * frames never appear on the site.
 */
export function AdSlot({ placement, className }: AdSlotProps) {
  const slot = getAdSenseSlot(placement);
  const pushed = useRef(false);

  useEffect(() => {
    if (!slot || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (error) {
      console.error("AdSense push failed", error);
    }
  }, [slot]);

  if (!slot) return null;

  return (
    <aside
      aria-label="Advertisement"
      className={cn("my-8 w-full", className)}
    >
      <p className="mb-2 text-center text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
        Advertisement
      </p>
      <ins
        className="adsbygoogle block w-full"
        style={{ display: "block" }}
        data-ad-client={getAdSenseClient()}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
