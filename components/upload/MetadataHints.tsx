"use client";

import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function AutoBadge() {
  return (
    <Badge
      variant="info"
      className="h-5 px-1.5 text-[10px] font-semibold uppercase tracking-wide"
    >
      Auto
    </Badge>
  );
}

export function AutoFillNotice({ hasAutoValues }: { hasAutoValues: boolean }) {
  return (
    <p
      role="note"
      className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground"
    >
      <Sparkles
        className="mt-0.5 size-3.5 shrink-0 text-primary"
        aria-hidden="true"
      />
      <span>
        {hasAutoValues
          ? "Auto-filled from the file name — edit any field if needed."
          : "We couldn't read all the details from the file name — fill them in below."}
      </span>
    </p>
  );
}
