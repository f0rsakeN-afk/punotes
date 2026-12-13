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

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useGetStats } from "@/services/stats";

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

function StatSkeleton() {
  return (
    <div className="animate-pulse text-center">
      <div className="mx-auto mb-3 size-5 rounded bg-muted" />
      <div className="mx-auto mb-1 h-8 w-16 rounded bg-muted" />
      <div className="mx-auto h-4 w-20 rounded bg-muted" />
    </div>
  );
}

export default function AboutPage() {
  const { data: stats, isLoading } = useGetStats();

  const statItems = [
    { label: "Active Students", value: stats?.userCount.toLocaleString() ?? "—", icon: Users },
    { label: "Notes Available", value: stats?.notesCount.toLocaleString() ?? "—", icon: FileText },
    { label: "Syllabus Files", value: stats?.syllabusCount.toLocaleString() ?? "—", icon: BookOpen },
    { label: "Past Questions", value: stats?.pyqCount.toLocaleString() ?? "—", icon: GraduationCap },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/60 py-16 sm:py-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-20 [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]"
        />
        <div className="relative mx-auto max-w-3xl text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <p className="mb-5 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Built with purpose
          </p>
          <h1 className="mb-6 font-heading text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl md:text-6xl">
            Empowering students.
            <br />
            <span className="text-primary">Sharing knowledge.</span>
          </h1>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            A centralized hub for Purbanchal University notes, resources, and
            academic materials built by students, for students.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="rounded-xl border border-border/60 bg-muted/30 px-4 py-8 sm:px-6" aria-live="polite" aria-atomic="true">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4" role="status" aria-live="polite">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)
            : statItems.map((stat, i) => (
                <div key={stat.label} className="text-center animate-in fade-in slide-in-from-bottom-4 duration-300" style={{ animationDelay: `${i * 75}ms` }}>
                  <stat.icon className="mx-auto mb-3 size-5 text-primary" aria-hidden="true" />
                  <div className="mb-1 font-heading text-2xl font-bold tabular-nums text-foreground sm:text-3xl">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
              ))}
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {isLoading ? "Loading statistics" : `Loaded ${statItems.length} statistics`}
        </span>
      </section>

      {/* Mission */}
      <section className="py-12">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className="mb-3 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-primary">
              Our Mission
            </p>
            <h2 className="mb-4 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Democratizing Education
            </h2>
            <p className="mb-6 leading-relaxed text-muted-foreground">
              We believe that quality education resources should be accessible to everyone.
              PuNotes bridges the gap between students who have notes and students who need them,
              creating a collaborative learning environment where knowledge flows freely.
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Globe data-icon="inline-start" className="size-4 text-primary" />
              <span>Open to all PU students</span>
            </div>
          </div>

          {/* Mission visual */}
          <Card className="border-primary/15 bg-primary/5">
            <CardContent className="space-y-4 p-6">
              {[
                { icon: GraduationCap, title: "Academic Excellence", desc: "Curated, verified content for every subject" },
                { icon: Users, title: "Community Driven", desc: "Students helping students succeed" },
                { icon: Heart, title: "Always Free", desc: "No paywalls, no hidden costs" },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/20">
                    <item.icon data-icon="inline-start" className="size-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Creator */}
      <section className="border-t border-border/60 py-12">
        <div className="mb-10 text-center">
          <p className="mb-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Maintainer
          </p>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            Built &amp; Maintained by
          </h2>
        </div>
        <div className="flex justify-center">
          <Card className="w-full max-w-md">
            <CardContent className="flex flex-col items-center p-6 text-center">
              <Image
                src="https://avatars.githubusercontent.com/u/125626718?v=4"
                alt="f0rsakeN-afk"
                width={80}
                height={80}
                className="mb-4 size-20 rounded-full border-2 border-primary/20"
              />
              <h3 className="mb-1 font-heading text-lg font-semibold">Naresh Rajbanshi</h3>
              <p className="mb-3 text-xs text-muted-foreground">
                Computer Engineering · Purbanchal University
              </p>
              <p className="mb-4 text-sm italic text-muted-foreground">
                &ldquo;I&apos;m afraid I&apos;ll disappear long before<br />
                my heart ever learns to let go.&rdquo;
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Button variant="outline" asChild>
                  <a href="https://nareshrajbanshi.com.np" target="_blank" rel="author noopener">
                    <Globe data-icon="inline-start" className="size-4" />
                    Portfolio
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="https://github.com/f0rsaken-afk" target="_blank" rel="noopener noreferrer">
                    <GithubIcon className="size-4" />
                    GitHub
                  </a>
                </Button>
                <Button asChild>
                  <a href="/share">Contribute</a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Built and maintained with care.
        </p>
      </section>

      {/* FAQ */}
      <section className="border-t border-border/60 py-12">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8 text-center">
            <p className="mb-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              FAQ
            </p>
            <h2 className="font-heading text-2xl font-bold tracking-tight">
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
