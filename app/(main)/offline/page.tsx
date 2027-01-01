import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "You are offline",
  description: "You are currently offline. Check your connection and try again.",
  robots: PRIVATE_ROBOTS,
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-4 text-center">
      <div className="grid size-12 place-items-center rounded-xl border border-border bg-card text-muted-foreground shadow-xs">
        <WifiOff className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h1 className="font-display text-3xl leading-tight font-semibold tracking-[-0.03em] text-foreground">
        You are offline
      </h1>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
        Check your internet connection. Some pages are available offline once
        visited.
      </p>
      <Button asChild className="mt-3 h-10">
        <Link href="/">Go home</Link>
      </Button>
    </div>
  );
}
