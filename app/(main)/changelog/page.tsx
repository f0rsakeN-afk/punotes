import type { LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import {
  Accessibility,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileText,
  Activity,
  ClipboardList,
  Filter,
  GraduationCap,
  Link2,
  LayoutGrid,
  Monitor,
  Moon,
  ScrollText,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
} from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Changelog",
  description:
    "New features, fixes, and polish shipping to PuNotes, the free study resource library for Purbanchal University students.",
  alternates: { canonical: "/changelog" },
  openGraph: {
    title: "Changelog | PuNotes",
    description:
      "New features, fixes, and polish shipping to PuNotes for Purbanchal University students.",
    url: `${SITE_URL}/changelog`,
    siteName: "PuNotes",
    locale: "en_US",
    type: "website",
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: "Changelog | PuNotes",
    description:
      "New features, fixes, and polish shipping to PuNotes for Purbanchal University students.",
    images: DEFAULT_TWITTER_IMAGES,
  },
  robots: INDEXABLE_ROBOTS,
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
    version: "v2.5.0",
    date: "2026-12-31",
    dateLabel: "December 31, 2026",
    title: "Clearer analytics, a full UI polish, and AdSense readiness",
    description:
      "A site-wide usability pass, richer public analytics, and a privacy-first ad setup that keeps ads off tools, forms, and private pages.",
    latest: true,
    changes: [
      {
        icon: BarChart3,
        title: "More useful analytics and new charts",
        description:
          "The analytics page now uses Bklit charts for traffic trends, user growth, popular pages, traffic sources, devices, and content distribution. It also shows 30-day views, unique visitors, average views per visitor, active users, and pages visited, with popular pages backed by a ranked list so the data is always readable.",
      },
      {
        icon: ShieldCheck,
        title: "AdSense-ready and privacy-conscious",
        description:
          "Added the AdSense verification script and account meta, published ads.txt, and documented advertising and cookies in the privacy policy. Manual ad units only render on public content pages when slot IDs are configured, and never appear in admin tools, auth prompts, forms, favorites, requests, or empty states.",
      },
      {
        icon: Sparkles,
        title: "Sharper everyday flows",
        description:
          "Search deep links now scroll to and highlight the focused resource, favorites refetch enriched metadata safely, sharing uses X branding with a native device share option, and the admin area gains clearer navigation plus searchable audit logs with readable dates.",
      },
      {
        icon: Smartphone,
        title: "Forms and touch targets refined",
        description:
          "Request, feedback, share, semester, and upload forms now show required markers, per-field errors with accessible descriptions, and consistent success states. Touch targets, dialogs, footer links, and FAQ links are easier to use on small screens.",
      },
      {
        icon: Users,
        title: "Clearer public metrics",
        description:
          "Public analytics no longer expose admin-only moderation metrics. Visit dates are stored and formatted consistently in UTC, invalid cached chart dates are filtered safely, and the analytics cache refreshes with the expanded dataset.",
      },
    ],
  },
  {
    version: "v2.4.0",
    date: "2026-12-30",
    dateLabel: "December 30, 2026",
    title: "Your semester, resource requests, and demand insights",
    description:
      "Save your semester to your account, ask for resources the library is missing, and give admins a private view of what students actually need.",
    changes: [
      {
        icon: GraduationCap,
        title: "My Semester, saved to your account",
        description:
          "Signed-in students can save their branch and semester to their account. The home page then shows matching counts and the latest notes, with no localStorage involved, and preferences can be changed at any time.",
      },
      {
        icon: ClipboardList,
        title: "Request missing resources",
        description:
          "A public request form lets anyone ask for notes, syllabus, or past questions, pre-filled from the page you were browsing. Admins can review requests, mark them fulfilled or declined, reopen them, and keep a full audit trail.",
      },
      {
        icon: BarChart3,
        title: "Demand insights for admins",
        description:
          "Admins can see the most requested subjects and normalized zero-result searches alongside preview, copy, share, and outbound-open counts. Client events are verified against real resources so branch and semester data stays accurate.",
      },
      {
        icon: ShieldCheck,
        title: "Private and validated by default",
        description:
          "Request and event APIs are CSRF-protected, rate-limited, body-limited, and return private, no-store responses. Zero-result queries strip unsafe characters and email-like text, public responses never expose requester or internal identifiers, and a daily cleanup job removes usage events after 90 days and resolved requests after 180 days.",
      },
    ],
  },
  {
    version: "v2.3.0",
    date: "2026-12-30",
    dateLabel: "December 30, 2026",
    title: "Contributor profiles and a privacy-first member directory",
    description:
      "Contributors are credited across the app, and signed-in members get a secure All Users directory with strict data minimization.",
    changes: [
      {
        icon: Sparkles,
        title: "Contributor profiles on every resource",
        description:
          "Notes, syllabus files, past questions, search results, public-link reviews, audit logs, and feedback now show contributor names and avatars with safe fallbacks.",
      },
      {
        icon: Users,
        title: "All Users directory",
        description:
          "Signed-in members can browse registered accounts with search and pagination. Admins also get role and status filters plus moderation timestamps, while normal viewers only see display names and avatars.",
      },
      {
        icon: ShieldCheck,
        title: "Emails and internal IDs stay server-side",
        description:
          "Emails, Stack IDs, and internal Prisma user IDs are excluded from user-facing and admin payloads, unsafe avatar links are dropped, email-like display names are hidden, and directory responses are rate-limited with private, no-store headers.",
      },
    ],
  },
  {
    version: "v2.2.0",
    date: "2026-12-29",
    dateLabel: "December 29, 2026",
    title: "Hardened, faster, and easier to use",
    description:
      "A full-site pass improving account safety, search and previews, offline reading, accessibility, and everyday reliability.",
    changes: [
      {
        icon: ShieldCheck,
        title: "Safer accounts and submissions",
        description:
          "Suspended or blocked accounts can't use protected views or APIs, public link approvals are validated and published atomically, and admin actions are recorded in the audit trail.",
      },
      {
        icon: Search,
        title: "Faster, clearer search",
        description:
          "Search queries escape wildcards correctly, results stay sorted consistently, and caches clear as soon as notes, syllabus, or past questions change.",
      },
      {
        icon: FileText,
        title: "Shareable PDF previews",
        description:
          "Drive previews now update the URL so the browser back button closes them, with a loading timeout, retry option, and better mobile sizing.",
      },
      {
        icon: Smartphone,
        title: "More reliable offline mode",
        description:
          "The install prompt and offline fallback page are more forgiving, the app no longer reloads when the connection returns, and the manifest matches the app theme.",
      },
      {
        icon: Accessibility,
        title: "Accessible, touch-friendly controls",
        description:
          "Icons are hidden from screen readers, dialogs and filters have clearer labels, touch targets are easier to tap, and reduced-motion preferences skip decorative confetti.",
      },
      {
        icon: Activity,
        title: "Clearer reports and analytics",
        description:
          "Usage reports group visits by period in the database, export clean CSV files, and show proper retry and empty states instead of misleading placeholders.",
      },
      {
        icon: CheckCircle2,
        title: "Forgiving everyday actions",
        description:
          "Favorites and collection removals can be undone, collection deletion asks first, uploads can be cancelled, and copy actions tell you when copying fails.",
      },
      {
        icon: Link2,
        title: "Verified Google links",
        description:
          "Submissions now accept Google Docs, Sheets, and Slides alongside Drive files, and every Google link is checked for public access before it can be accepted or published.",
      },
      {
        icon: Zap,
        title: "Lighter, steadier app shell",
        description:
          "Unused packages and routes were removed, markdown notes render safely on the server, audit logs load defensively, and timers, observers, and requests clean up when leaving a page.",
      },
      {
        icon: Sparkles,
        title: "Better loading and error recovery",
        description:
          "Admin pages now have loading and error boundaries, analytics and feedback surface retry controls, and empty states explain what went wrong.",
      },
    ],
  },
  {
    version: "v2.1.0",
    date: "2026-12-28",
    dateLabel: "December 28, 2026",
    title: "Cleaner filters and synced themes",
    description:
      "Fixes that make browsing notes, reading stats, and switching themes feel consistent on every screen.",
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
