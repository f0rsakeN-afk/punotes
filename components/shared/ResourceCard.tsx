import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { FileText } from "lucide-react";

import { cn } from "@/lib/utils";
import type { PublicUserProfile } from "@/lib/userProfile";
import { ContributorBadge } from "./ContributorBadge";

/**
 * One card shell for every downloadable resource (notes, syllabus, PYQs).
 * Keeps icon, title, meta and action rows aligned across pages.
 */
export function ResourceCard({
  icon: Icon = FileText,
  title,
  subtitle,
  meta,
  contributor,
  topRight,
  actions,
  className,
  titleClassName,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  contributor?: PublicUserProfile | null;
  topRight?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  titleClassName?: string;
}) {
  return (
    <article
      className={cn(
        "group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-xs transition-[border-color,box-shadow] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:shadow-sm",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15"
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              "truncate font-heading text-[0.95rem] leading-snug font-semibold tracking-tight text-foreground",
              titleClassName
            )}
          >
            {title}
          </h3>
          {subtitle ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        {topRight ? (
          <div className="flex shrink-0 items-center gap-1">{topRight}</div>
        ) : null}
      </div>

      {meta ? (
        <p className="pl-12 text-xs text-muted-foreground">{meta}</p>
      ) : null}

      {contributor ? (
        <div className="min-w-0 pl-12">
          <ContributorBadge
            contributor={contributor}
            className="max-w-full"
          />
        </div>
      ) : null}

      {actions ? (
        <div className="flex flex-wrap items-center gap-1.5 pl-12">{actions}</div>
      ) : null}
    </article>
  );
}

export function ResourceGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
        className
      )}
    >
      {children}
    </div>
  );
}

export function ResourceSkeleton({ withFavorite = false }: { withFavorite?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="rounded-xl border border-border bg-card p-5 shadow-xs"
    >
      <div className="flex animate-pulse flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="size-9 shrink-0 rounded-lg bg-muted" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-3.5 w-2/3 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
          </div>
          {withFavorite ? <div className="h-8 w-8 rounded-lg bg-muted" /> : null}
        </div>
        <div className="h-3 w-1/4 pl-12">
          <div className="h-3 w-16 rounded bg-muted" />
        </div>
        <div className="flex items-center gap-1.5 pl-12">
          <div className="h-8 w-16 rounded-lg bg-muted" />
          <div className="h-8 w-20 rounded-lg bg-muted" />
          <div className="h-8 w-8 rounded-lg bg-muted" />
        </div>
      </div>
    </div>
  );
}
