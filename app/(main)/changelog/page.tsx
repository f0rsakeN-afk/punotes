import type { LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Activity,
  Filter,
  LayoutGrid,
  Monitor,
  Moon,
  ScrollText,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = {
  title: "Changelog",
  description:
    "New features, fixes, and polish shipping to PuNotes, the free study resource library for Purbanchal University students.",
  alternates: { canonical: "/changelog" },
};

type Change = {
  icon: LucideIcon;
  title: string;
  description: string;
};

type Release = {
  version: string;
  date: string;
  dateLabel: string;
  title: string;
  description: string;
  latest?: boolean;
  changes: Change[];
};

const releases: Release[] = [
  {
    version: "v2.1.0",
    date: "2026-12-28",
    dateLabel: "December 28, 2026",
    title: "Cleaner filters and synced themes",
    description:
      "Fixes that make browsing notes, reading stats, and switching themes feel consistent on every screen.",
    latest: true,
    changes: [
      {
        icon: Filter,
        title: "Cleaner subject filters",
        description:
          "Semester notes hide blank subjects and merge case variants like ai and AI into one filter chip.",
      },
      {
        icon: LayoutGrid,
        title: "About stats aligned everywhere",
        description:
          "The About page counters now share one icon-and-label rhythm on phones, tablets, and desktops.",
      },
      {
        icon: Moon,
        title: "Theme switch in one frame",
        description:
          "Light and dark mode now update every surface together instead of animating at different speeds.",
      },
      {
        icon: FileText,
        title: "Redesigned release notes",
        description:
          "Changelog entries are easier to scan with a clear version column and consistent change rows.",
      },
      {
        icon: ScrollText,
        title: "Cleaner page titles",
        description:
          "Browser tabs now show each page name once instead of repeating PuNotes, and the Analytics page labels its own tab.",
      },
      {
        icon: BookOpen,
        title: "Notes render on first paint",
        description:
          "Study note pages now serve their saved content straight from the server instead of flashing a loader and then an error state.",
      },
      {
        icon: Monitor,
        title: "Steady layouts while pages load",
        description:
          "Pages no longer flash a spinner or mismatched skeleton before content, and the banner, share counters, and header search hint hold their final layout from the first frame.",
      },
      {
        icon: Smartphone,
        title: "Stats that fit small screens",
        description:
          "Analytics cards move trend badges beside their values, share counters keep full labels, and chart placeholders match the loaded grid on every phone width.",
      },
      {
        icon: Activity,
        title: "Calmer, steadier motion",
        description:
          "Upload progress now animates with transforms instead of width, and loading placeholders match their final layout across analytics, reports, notes, and resource actions.",
      },
      {
        icon: Zap,
        title: "Stats load in one pass",
        description:
          "Home counters, About totals, and analytics now fetch their data together instead of waiting on back-to-back queries, so numbers appear sooner.",
      },
      {
        icon: Sparkles,
        title: "Lighter, smoother pages",
        description:
          "Saved notes share one live state across every card, notes search stays responsive while filtering, and public pages ship less JavaScript on first load.",
      },
    ],
  },
  {
    version: "v2.0.0",
    date: "2026-01-18",
    dateLabel: "January 18, 2026",
    title: "The Big Polish Update",
    description:
      "A complete visual overhaul, performance optimizations, and offline capabilities.",
    changes: [
      {
        icon: Sparkles,
        title: "New premium UI",
        description:
          "Redesigned header, polished cards, and refined typography.",
      },
      {
        icon: Smartphone,
        title: "Offline capabilities (PWA)",
        description:
          "Install PuNotes on your device. Works offline with smart caching.",
      },
      {
        icon: Zap,
        title: "Performance boost",
        description:
          "Implemented intelligent data prefetching for an instant feel.",
      },
      {
        icon: CheckCircle2,
        title: "Quality of life",
        description:
          "Direct theme toggle, improved legal pages, and smoother page transitions.",
      },
    ],
  },
  {
    version: "v1.0.0",
    date: "2025-12-15",
    dateLabel: "December 15, 2025",
    title: "Initial Release",
    description: "The first version of PuNotes is live.",
    changes: [
      {
        icon: FileText,
        title: "Note sharing",
        description:
          "Upload and browse study notes organized by branch and semester.",
      },
      {
        icon: BookOpen,
        title: "Semester library",
        description:
          "Branch and semester pages keep every subject in one place.",
      },
      {
        icon: ScrollText,
        title: "Dark mode support",
        description:
          "A low-light theme for late-night study sessions.",
      },
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Release notes"
        title="Changelog"
        description="New features, fixes, and polish shipping to PuNotes."
        className="mb-10 sm:mb-12"
      />

      <ol className="border-t border-line">
        {releases.map((release) => (
          <li
            key={release.version}
            className="border-b border-line py-8 last:border-b-0 sm:py-10"
          >
            <article className="grid gap-4 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-10">
              <header className="flex flex-wrap items-center gap-x-3 gap-y-2 md:sticky md:top-24 md:flex-col md:items-start md:self-start md:gap-2">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={release.latest ? "default" : "secondary"}
                    className="font-semibold tabular-nums"
                  >
                    {release.version}
                  </Badge>
                  {release.latest ? (
                    <span className="text-xs font-medium text-primary">
                      Latest
                    </span>
                  ) : null}
                </div>
                <time
                  dateTime={release.date}
                  className="text-xs text-muted-foreground"
                >
                  {release.dateLabel}
                </time>
              </header>

              <div className="min-w-0">
                <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                  {release.title}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {release.description}
                </p>

                <ul className="mt-6 space-y-4">
                  {release.changes.map((change) => {
                    const Icon = change.icon;
                    return (
                      <li key={change.title} className="flex gap-3">
                        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                          <Icon
                            className="size-3.5"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {change.title}
                          </p>
                          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                            {change.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
