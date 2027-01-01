import Link from "next/link";
import {
  ArrowUpRightIcon,
  BookMarkedIcon,
  BookOpenIcon,
  ScrollTextIcon,
  StarIcon,
  UploadIcon,
  UsersIcon,
} from "@/components/shared/ClientIcons";
import { shellButtonClass } from "@/components/shared/shellStyles";
import { AdSlot } from "@/components/ads/AdSlot";
import { HomeQuickCount } from "@/components/home/HomeQuickCount";
import { HomeAnalyticsSection } from "@/components/home/HomeAnalyticsSection";
import { MySemesterSection } from "@/components/home/MySemesterSection";
import { getCurrentUser } from "@/lib/auth";
import { studyPreferenceFromUser } from "@/lib/academicOptions";
import { getMySemesterOverview } from "@/lib/resourceRequestsServer";
import type { MySemesterOverview } from "@/lib/resourceRequests";
import {
  getAboutStats,
  getHomeVisitStats,
  type AboutStatsData,
  type HomeAnalyticsData,
} from "@/lib/stats";

const eyebrow = "eyebrow text-primary";

function HeroSection() {
  return (
    <section className="frame-line-bottom relative">
      {/* A quiet grid, not a glow: structure without decoration. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-[calc(-1*var(--frame-pad))] left-[calc(-1*var(--frame-pad))] bg-[linear-gradient(to_right,var(--line)_1px,transparent_1px),linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] bg-[size:56px_56px] opacity-70 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]"
      />
      <div className="relative mx-auto max-w-3xl px-1 py-20 text-center sm:py-28">
        <p className="eyebrow mb-6 inline-flex items-center gap-2 text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          Free · Community maintained
        </p>

        <h1 className="mb-6 font-display text-4xl leading-[0.98] font-semibold tracking-[-0.025em] text-foreground min-[400px]:text-[2.75rem] sm:text-6xl md:text-[4.5rem]">
          Study smarter at
          <br />
          <span className="text-primary">Purbanchal University.</span>
        </h1>

        <p className="mx-auto mb-10 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Notes, syllabus, and past questions for every branch and semester,
          free for every student.
        </p>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/pdfs"
            className={shellButtonClass({
              size: "lg",
              className: "w-full sm:w-auto",
            })}
          >
            Browse Notes
            <ArrowUpRightIcon className="size-4 transition-transform duration-200 group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5" />
          </Link>
          <Link
            href="/share"
            className={shellButtonClass({
              variant: "outline",
              size: "lg",
              className: "w-full sm:w-auto",
            })}
          >
            <UploadIcon className="size-4" />
            Contribute
          </Link>
        </div>

        <p className="mt-6 font-handwritten -rotate-2 text-lg leading-none text-muted-foreground">
          free, always
        </p>

        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
          Created by{" "}
          <a
            href="https://nareshrajbanshi.com.np"
            target="_blank"
            rel="author me noopener"
            className="rounded-sm font-medium text-foreground underline decoration-line decoration-1 underline-offset-4 transition-colors outline-none hover:text-primary hover:decoration-primary/40 focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            Naresh Rajbanshi
          </a>{" "}
          &middot;{" "}
          <a
            href="https://nareshrajbanshi.com.np"
            target="_blank"
            rel="me noopener"
            className="rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            nareshrajbanshi.com.np
          </a>
        </p>
      </div>
    </section>
  );
}

function QuickAccessSection({ stats }: { stats: AboutStatsData | null }) {
  const links = [
    {
      icon: BookMarkedIcon,
      label: "Notes",
      href: "/pdfs",
      caption: "Semester-wise notes for every branch.",
      count: (
        <HomeQuickCount
          value={stats?.notesCount}
          fallback="All semesters"
          suffix="files"
          className="font-display text-[2rem] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums"
          suffixClassName="text-sm font-normal tracking-normal text-muted-foreground"
        />
      ),
    },
    {
      icon: BookOpenIcon,
      label: "Syllabus",
      href: "/syllabus",
      caption: "The full course structure, branch by branch.",
      count: (
        <HomeQuickCount
          value={stats?.syllabusCount}
          fallback="All branches"
          suffix="files"
          className="font-display text-[2rem] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums"
          suffixClassName="text-sm font-normal tracking-normal text-muted-foreground"
        />
      ),
    },
    {
      icon: ScrollTextIcon,
      label: "Past Questions",
      href: "/pyqs",
      caption: "Previous year papers and their solutions.",
      count: (
        <HomeQuickCount
          value={stats?.pyqCount}
          fallback="All papers"
          suffix="papers"
          className="font-display text-[2rem] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums"
          suffixClassName="text-sm font-normal tracking-normal text-muted-foreground"
        />
      ),
    },
  ];

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <div className="grid grid-cols-1 divide-y divide-line overflow-hidden rounded-xl border border-border bg-card shadow-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="group relative flex flex-col justify-between gap-8 p-5 outline-none transition-colors duration-200 hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <link.icon
                    className="size-3.5 text-primary"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {link.label}
                </span>
                <ArrowUpRightIcon
                  className="size-4 shrink-0 text-muted-foreground/50 transition-[color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </div>
              <div>
                <p>{link.count}</p>
                <p className="mt-2 max-w-[15rem] text-xs leading-relaxed text-muted-foreground">
                  {link.caption}
                </p>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-4 flex justify-center sm:justify-end">
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-xs transition-[border-color,color] duration-150 outline-none hover:border-primary/40 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <BookMarkedIcon className="size-3.5 text-primary" aria-hidden="true" />
            Browse by subject
            <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ContributeSection() {
  return (
    <section className="frame-line-top py-12 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <p className={eyebrow}>Contribute</p>
            <h2 className="mt-3 font-heading text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">
              Have notes to share?
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Share notes, syllabus, or past questions from your Drive or
              upload directly. Once reviewed, they help every PU student
              studying for the same exam.
            </p>
          </div>
          <Link
            href="/share"
            className={shellButtonClass({
              variant: "outline",
              size: "defaultTall",
              className: "w-full sm:w-auto",
            })}
          >
            Share resources
            <ArrowUpRightIcon className="size-4 transition-transform duration-200 group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  const features = [
    {
      icon: BookMarkedIcon,
      title: "Complete notes",
      desc: "Semester-wise materials across every branch.",
    },
    {
      icon: UsersIcon,
      title: "Community driven",
      desc: "Uploaded and reviewed by PU students.",
    },
    {
      icon: StarIcon,
      title: "Always free",
      desc: "Free to browse, with no paywalls or hidden costs.",
    },
  ];

  return (
    <section className="frame-line-top py-12 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <p className={eyebrow}>Why PuNotes</p>
        <h2 className="mt-3 mb-10 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Made for PU semesters.
        </h2>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-0">
          {features.map((f, i) => (
            <div
              key={f.title}
              className={
                i > 0
                  ? "sm:border-l sm:border-line sm:pl-6 lg:pl-8"
                  : "sm:pr-6 lg:pr-8"
              }
            >
              <f.icon
                className="mb-4 size-4 text-primary"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h3 className="font-heading text-base font-semibold tracking-tight text-foreground">
                {f.title}
              </h3>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function HomeSections() {
  // Content counts and visit totals are cached independently (1h vs 5min) and
  // fetched together. Content counts are reused for the analytics strip so the
  // user and anonymous-session queries only run once per request.
  const [stats, visits, currentUser] = await Promise.all([
    getAboutStats(),
    getHomeVisitStats(),
    getCurrentUser(),
  ]);

  const preference = studyPreferenceFromUser(currentUser);
  let semesterOverview: MySemesterOverview | null = null;
  if (preference) {
    try {
      semesterOverview = await getMySemesterOverview(preference);
    } catch (error) {
      console.error("Error loading My Semester overview:", error);
    }
  }

  const analytics: HomeAnalyticsData | null = visits
    ? {
        overview: {
          totalVisits: visits.totalVisits,
          visits7Days: visits.visits7Days,
          uniqueVisitors7Days: visits.uniqueVisitors7Days,
        },
        content: {
          totalUsers: stats?.userCount ?? null,
          anonymousUsers: stats?.anonymousUsers ?? null,
        },
      }
    : null;

  return (
    <div>
      <HeroSection />
      <MySemesterSection
        signedIn={Boolean(currentUser)}
        initialPreference={preference}
        initialOverview={semesterOverview}
      />
      <QuickAccessSection stats={stats} />
      <div className="mx-auto max-w-4xl">
        <AdSlot placement="home" className="my-4 sm:my-6" />
      </div>
      <ContributeSection />
      <FeaturesSection />
      <HomeAnalyticsSection data={analytics} />
    </div>
  );
}
