"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import {
  ArrowUpRight,
  BookMarked,
  Users,
  BookOpen,
  HelpCircle,
  Upload,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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

function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-border/60">
      {/* A quiet grid, not a glow: structure without decoration. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-25 [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]"
      />
      <div className="relative mx-auto max-w-3xl px-1 py-20 text-center sm:py-28">
        <p className="mb-5 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Free · Community maintained
        </p>

        <h1 className="mb-5 font-heading text-4xl font-bold leading-[1.06] tracking-tight text-foreground sm:text-5xl md:text-6xl">
          Study smarter at
          <br />
          <span className="text-primary">Purbanchal University.</span>
        </h1>

        <p className="mx-auto mb-9 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Notes, syllabus, and past questions — organized by branch and semester,
          and free for every student.
        </p>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" className="w-full gap-2 sm:w-auto" asChild>
            <Link href="/pdfs">
              Browse Notes
              <ArrowUpRight className="size-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" className="w-full gap-2 sm:w-auto" asChild>
            <Link href="/share">
              <Upload className="size-4" />
              Contribute
            </Link>
          </Button>
        </div>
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
    <section className="py-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <Card className="h-full transition-colors hover:border-border hover:bg-accent/50">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <link.icon className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{link.label}</p>
                    <p className="text-xs text-muted-foreground">{link.desc}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContributeSection() {
  return (
    <section className="py-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <Card className="border-border/70 bg-muted/40">
          <CardContent className="flex flex-col items-center gap-4 p-6 sm:flex-row">
            <div className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <Upload className="size-5" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-sm font-semibold">Have notes to share?</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Help fellow students by contributing study materials
              </p>
            </div>
            <Button size="sm" variant="outline" className="shrink-0" asChild>
              <Link href="/share">Get Started</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function FeaturesSection() {
  const features = [
    { icon: BookMarked, title: "Complete Notes", desc: "Semester-wise materials for all branches" },
    { icon: Users, title: "Community Driven", desc: "Uploaded by students, for students" },
    { icon: Star, title: "100% Free", desc: "No hidden fees or paywalls" },
  ];

  return (
    <section className="border-t border-border/60 py-10 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <h2 className="mb-6 text-center font-heading text-lg font-semibold">Why PuNotes</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title} className="bg-card">
              <CardContent className="flex items-start gap-3 p-5">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <f.icon className="size-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">{f.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{f.desc}</p>
                </div>
              </CardContent>
            </Card>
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
    <section className="py-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <Card className="border-border/70 bg-muted/40">
          <CardContent className="p-5">
            <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
              {items.map((item) => (
                <div key={item.label}>
                  <p className="text-xl font-bold tabular-nums">
                    {item.value.toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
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
