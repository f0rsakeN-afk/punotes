import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CheckCircle2, Smartphone, Sparkles, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { cn } from "@/lib/utils";

export default function ChangelogPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        center
        eyebrow="Release notes"
        title="Changelog"
        description="We're constantly improving PuNotes. Here's what we've been working on."
        className="mb-10"
      />

      <ol className="relative space-y-6 before:absolute before:inset-y-2 before:left-2 before:w-px before:bg-border">
        <ChangelogItem
          version="v2.0.0"
          date="January 18, 2026"
          title="The Big Polish Update"
          description="A complete visual overhaul, performance optimizations, and offline capabilities."
          isMajor
        >
          <ul className="space-y-3">
            <ChangeItem
              icon={Sparkles}
              title="New premium UI"
              description="Redesigned header, polished cards, and refined typography."
            />
            <ChangeItem
              icon={Smartphone}
              title="Offline capabilities (PWA)"
              description="Install PuNotes on your device. Works offline with smart caching."
            />
            <ChangeItem
              icon={Zap}
              title="Performance boost"
              description="Implemented intelligent data prefetching for an instant feel."
            />
            <ChangeItem
              icon={CheckCircle2}
              title="Quality of life"
              description="Direct theme toggle, improved legal pages, and smoother page transitions."
            />
          </ul>
        </ChangelogItem>

        <ChangelogItem
          version="v1.0.0"
          date="December 15, 2025"
          title="Initial Release"
          description="The first version of PuNotes is live."
        >
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            <li>Basic note sharing functionality</li>
            <li>Branch and semester organization</li>
            <li>Dark mode support</li>
          </ul>
        </ChangelogItem>
      </ol>
    </div>
  );
}

function ChangelogItem({
  version,
  date,
  title,
  description,
  children,
  isMajor,
}: {
  version: string;
  date: string;
  title: string;
  description: string;
  children: ReactNode;
  isMajor?: boolean;
}) {
  return (
    <li className="relative pl-8">
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-2 top-6 size-3 -translate-x-1/2 rounded-full ring-4 ring-background",
          isMajor ? "bg-primary" : "bg-muted-foreground/40"
        )}
      />

      <div
        className={cn(
          "rounded-xl border bg-card p-5 shadow-xs sm:p-6",
          isMajor ? "border-primary/30" : "border-border/70"
        )}
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge variant={isMajor ? "default" : "secondary"} className="font-semibold">
            {version}
          </Badge>
          <span className="text-xs text-muted-foreground">{date}</span>
        </div>

        <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="mt-4">{children}</div>
      </div>
    </li>
  );
}

function ChangeItem({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </li>
  );
}
