"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import {
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  Users,
  BookOpen,
  HelpCircle,
  Upload,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";

function useHomeStats() {
  return useQuery({
    queryKey: ["home-stats"],
    queryFn: async () => {
      const res = await axios.get("/api/stats/about");
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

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

        <h1 className="mb-6 font-display text-[2.75rem] leading-[0.98] font-semibold tracking-[-0.025em] text-foreground sm:text-6xl md:text-[4.5rem]">
          Study smarter at
          <br />
          <span className="text-primary">Purbanchal University.</span>
        </h1>

        <p className="mx-auto mb-10 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Notes, syllabus, and past questions for every branch and semester,
          free for every student.
        </p>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" className="w-full gap-2 sm:w-auto" asChild>
            <Link href="/pdfs">
              Browse Notes
              <ArrowUpRight className="size-4 transition-transform duration-200 group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5" />
            </Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="w-full gap-2 sm:w-auto"
            asChild
          >
            <Link href="/share">
              <Upload className="size-4" />
              Contribute
            </Link>
          </Button>
        </div>

        <p className="mt-6 font-handwritten -rotate-2 text-lg leading-none text-muted-foreground">
          free, always
        </p>
      </div>
    </section>
  );
}

function QuickAccessSection() {
  const { data } = useHomeStats();

  const links = [
    {
      icon: BookMarked,
      label: "Notes",
      href: "/pdfs",
      desc: data?.notesCount ? `${data.notesCount} files` : "8 semesters",
    },
    {
      icon: BookOpen,
      label: "Syllabus",
      href: "/syllabus",
      desc: data?.syllabusCount ? `${data.syllabusCount} files` : "All branches",
    },
    {
      icon: HelpCircle,
      label: "Past Questions",
      href: "/pyqs",
      desc: data?.pyqCount ? `${data.pyqCount} papers` : "PYQs & solutions",
    },
  ];

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <div className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="group rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <div className="border-t border-line pt-5">
                <div className="mb-5 flex items-center justify-between">
                  <span className="grid size-9 place-items-center rounded-lg border border-border bg-card text-primary shadow-2xs transition-colors duration-200 group-hover:border-primary/30 group-hover:bg-primary/5">
                    <link.icon className="size-4" strokeWidth={1.75} />
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground/60 transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>
                <p className="font-heading text-base font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                  {link.label}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{link.desc}</p>
              </div>
            </Link>
          ))}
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
              Upload notes, syllabus, or past papers from your own Drive. Once
              reviewed, they help every PU student studying for the same exam.
            </p>
          </div>
          <Button variant="outline" className="h-10 w-full gap-2 sm:w-auto" asChild>
            <Link href="/share">
              Share resources
              <ArrowUpRight className="size-4 transition-transform duration-200 group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  const features = [
    {
      icon: BookMarked,
      title: "Complete notes",
      desc: "Semester-wise materials across every branch.",
    },
    {
      icon: Users,
      title: "Community driven",
      desc: "Uploaded and reviewed by PU students.",
    },
    {
      icon: Star,
      title: "Always free",
      desc: "No paywalls, no account required to browse.",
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

function AnalyticsSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["home-analytics"],
    queryFn: async () => {
      const res = await axios.get("/api/analytics/stats");
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  if (isLoading || !data) return null;

  const items = [
    { label: "Total Views", value: data.overview.totalVisits },
    { label: "This Week", value: data.overview.visits7Days },
    { label: "Visitors", value: data.overview.uniqueVisitors7Days },
    { label: "Users", value: data.content.totalUsers },
  ];

  return (
    <section className="frame-line-top py-10 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {items.map((item) => (
            <div key={item.label}>
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 font-heading text-2xl font-semibold tabular-nums text-foreground">
                {item.value.toLocaleString()}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function HomeSections() {
  return (
    <div>
      <HeroSection />
      <QuickAccessSection />
      <ContributeSection />
      <FeaturesSection />
      <AnalyticsSection />
    </div>
  );
}
