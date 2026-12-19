import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { PageHeader } from "./PageHeader";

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
    <>
      <div className="frame-line-bottom mb-8 pb-8">
        <PageHeader
          eyebrow={eyebrow}
          title={title}
          description={`Last updated: ${updated}`}
          className="mx-auto max-w-3xl"
        />
      </div>

      <div className="mx-auto max-w-3xl space-y-4">
        {sections.map((section, index) => (
          <section
            key={section.title}
            className="rounded-xl border border-border bg-card p-5 shadow-xs transition-[border-color,box-shadow] duration-200 ease-[var(--motion-ease-standard)] hover:border-foreground/15 hover:shadow-sm sm:p-6"
          >
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-lg",
                  toneStyles[section.tone ?? "default"]
                )}
              >
                <section.icon className="size-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 space-y-1.5">
                <h2 className="font-heading text-[0.95rem] font-semibold tracking-tight text-foreground">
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
    </>
  );
}
