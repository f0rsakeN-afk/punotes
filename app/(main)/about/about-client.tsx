"use client";

import Image from "next/image";
import {
  BookOpen,
  FileText,
  GraduationCap,
  Users,
  Globe,
  Heart,
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useGetStats } from "@/services/stats";

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

const faqs = [
  {
    q: "What is PuNotes?",
    a: "PuNotes is a centralized platform for Purbanchal University engineering students to access and share high-quality study materials, notes, and past questions.",
  },
  {
    q: "How can I contribute?",
    a: "Head to /share to submit notes, syllabus, or past questions. Your contributions go live after admin review and help hundreds of PU students.",
  },
  {
    q: "Is it free?",
    a: "Yes — PuNotes is and will always be 100% free for students. Our mission is accessible education for everyone.",
  },
  {
    q: "Who manages the platform?",
    a: "The platform is maintained by engineering students passionate about open-source technology and accessible education.",
  },
  {
    q: "What file formats are accepted for uploads?",
    a: "We accept PDF and DOCX files only. Please convert your files to PDF or DOCX format before uploading. Images should be converted to PDF first.",
  },
  {
    q: "What is the maximum file size for uploads?",
    a: "For direct file uploads, the maximum size is 25MB. For Google Drive links, you can share files up to 100MB. Please compress large files or use Google Drive for bigger content.",
  },
  {
    q: "Why is there a storage limit warning?",
    a: "We have limited storage space on our servers. Please only upload necessary files, avoid duplicates, and compress images before uploading. Every byte saved helps keep the platform sustainable.",
  },
  {
    q: "How long does it take for my submission to be approved?",
    a: "Submissions typically take 24-48 hours for review. Please be patient — our admin team reviews all contributions to ensure quality.",
  },
  {
    q: "Can I delete or edit my submissions?",
    a: "Currently, you cannot edit submissions once approved. If you need to remove duplicate or incorrect content, please contact an admin through the feedback page.",
  },
  {
    q: "My file won't upload. What should I do?",
    a: "First, ensure your file is under 25MB and in PDF or DOCX format. If you're still having issues, try using a Google Drive link instead. Clear your browser cache and try again.",
  },
];

const eyebrow =
  "text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-primary";

function StatSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-3 size-4 rounded bg-muted" />
      <div className="mb-1.5 h-8 w-16 rounded bg-muted" />
      <div className="h-4 w-24 rounded bg-muted" />
    </div>
  );
}

export default function AboutPage() {
  const { data: stats, isLoading } = useGetStats();

  const statItems = [
    {
      label: "Active Students",
      value: stats?.userCount.toLocaleString() ?? "—",
      icon: Users,
    },
    {
      label: "Notes Available",
      value: stats?.notesCount.toLocaleString() ?? "—",
      icon: FileText,
    },
    {
      label: "Syllabus Files",
      value: stats?.syllabusCount.toLocaleString() ?? "—",
      icon: BookOpen,
    },
    {
      label: "Past Questions",
      value: stats?.pyqCount.toLocaleString() ?? "—",
      icon: GraduationCap,
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--line)_1px,transparent_1px),linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] bg-[size:56px_56px] opacity-70 [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]"
        />
        <div className="relative mx-auto max-w-3xl px-1 py-16 text-center sm:py-20">
          <p className="mb-5 inline-flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
            About PuNotes
          </p>
          <h1 className="mb-5 font-display text-4xl leading-[1.02] tracking-[-0.015em] text-foreground sm:text-5xl md:text-6xl">
            Notes for every
            <br />
            <span className="text-primary italic">PU student.</span>
          </h1>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            A centralized hub for Purbanchal University notes, resources, and
            academic materials — built by students, for students.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section
        className="border-b border-line py-10"
        aria-live="polite"
        aria-atomic="true"
      >
        <div
          className="grid grid-cols-2 gap-8 sm:grid-cols-4"
          role="status"
          aria-live="polite"
        >
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)
            : statItems.map((stat) => (
                <div key={stat.label}>
                  <stat.icon
                    className="mb-3 size-4 text-primary"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div className="font-heading text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {stat.label}
                  </div>
                </div>
              ))}
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {isLoading
            ? "Loading statistics"
            : `Loaded ${statItems.length} statistics`}
        </span>
      </section>

      {/* Mission */}
      <section className="border-b border-line py-12 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
            <div>
              <p className={eyebrow}>Our Mission</p>
              <h2 className="mt-3 mb-4 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Open education, built by students.
              </h2>
              <p className="mb-6 text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
                We believe quality study resources should be accessible to
                everyone. PuNotes bridges the gap between students who have
                notes and students who need them — a collaborative space where
                knowledge flows freely.
              </p>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Globe
                  data-icon="inline-start"
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <span>Open to all PU students</span>
              </div>
            </div>

            <div className="divide-y divide-line rounded-xl border border-border/70 bg-card shadow-xs">
              {[
                {
                  icon: GraduationCap,
                  title: "Academic Excellence",
                  desc: "Curated, verified content for every subject",
                },
                {
                  icon: Users,
                  title: "Community Driven",
                  desc: "Students helping students succeed",
                },
                {
                  icon: Heart,
                  title: "Always Free",
                  desc: "No paywalls, no hidden costs",
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3 p-4">
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10">
                    <item.icon
                      data-icon="inline-start"
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Maintainer */}
      <section className="border-b border-line py-12 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
            <p className={eyebrow}>Maintainer</p>
            <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Built &amp; maintained by
            </h2>
          </div>

          <div className="flex flex-col items-center gap-6 rounded-xl border border-border/70 bg-card p-6 shadow-xs sm:flex-row sm:items-start sm:p-8">
            <Image
              src="https://avatars.githubusercontent.com/u/125626718?v=4"
              alt="Naresh Rajbanshi"
              width={80}
              height={80}
              className="size-16 shrink-0 rounded-full border border-border/70 object-cover sm:size-20"
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <h3 className="font-heading text-lg font-semibold tracking-tight text-foreground">
                Naresh Rajbanshi
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Computer Engineering · Purbanchal University
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                Keeping PuNotes free, fast, and useful for every Purbanchal
                University student.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <Button variant="outline" size="sm" asChild className="h-9">
                  <a
                    href="https://nareshrajbanshi.com.np"
                    target="_blank"
                    rel="author noopener"
                  >
                    <Globe data-icon="inline-start" className="size-4" />
                    Portfolio
                  </a>
                </Button>
                <Button variant="outline" size="sm" asChild className="h-9">
                  <a
                    href="https://github.com/f0rsaken-afk"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <GithubIcon className="size-4" />
                    GitHub
                  </a>
                </Button>
                <Button size="sm" asChild className="h-9">
                  <a href="/share">Contribute</a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8">
            <p className={eyebrow}>FAQ</p>
            <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Common questions
            </h2>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="text-left text-sm font-medium transition-colors hover:text-primary">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </div>
  );
}
