import * as React from "react";

import { cn } from "@/lib/utils";

/** Pill filter used for categories and subjects. */
export function FilterChip({
  active,
  children,
  onClick,
  className,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--motion-ease-standard)] outline-none focus-visible:ring-2 focus-visible:ring-ring/40 active:scale-[var(--motion-press-scale)] sm:h-9",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground",
        className
      )}
    >
      {children}
    </button>
  );
}
