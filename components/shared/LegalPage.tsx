import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type Tone = "default" | "warning" | "danger";

const toneStyles: Record<Tone, string> = {
  default: "bg-primary/10 text-primary",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
};

export interface LegalSection {
  icon: LucideIcon;
  title: string;
  body: string;
  tone?: Tone;
}

/**
 * Shared shell for legal pages (terms, privacy). Keeps the same heading,
 * surface, icon and spacing rhythm as the rest of the app.
 */
export function LegalPage({
  eyebrow,
  title,
  updated,
  sections,
}: {
  eyebrow: string;
  title: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8">
        <p className="mb-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-primary">
          {eyebrow}
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: {updated}</p>
      </header>

      <div className="space-y-4">
        {sections.map((section, index) => (
          <section
            key={section.title}
            className="rounded-xl border border-border/70 bg-card p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-lg",
                  toneStyles[section.tone ?? "default"]
                )}
              >
                <section.icon className="size-5" />
              </span>
              <div className="min-w-0 space-y-2">
                <h2 className="font-heading text-base font-semibold text-foreground">
                  {index + 1}. {section.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {section.body}
                </p>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
