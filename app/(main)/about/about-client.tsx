import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChevronDownIcon,
  GlobeIcon,
  GraduationCapIcon,
  HeartIcon,
  UsersIcon,
} from "@/components/shared/ClientIcons";
import { getAboutStats } from "@/lib/stats";
import { MAX_UPLOAD_SIZE_MB } from "@/lib/uploadLimits";

import { AboutStats } from "./about-stats";

const faqLinkClass =
  "rounded-sm font-medium text-primary underline decoration-primary/30 underline-offset-4 outline-none transition-colors hover:decoration-primary/60 focus-visible:ring-2 focus-visible:ring-ring/40";

const faqs = [
  {
    q: "What is PuNotes?",
    a: "PuNotes is a centralized platform for Purbanchal University engineering students to access and share high-quality study materials, notes, and past questions.",
  },
  {
    q: "How can I contribute?",
    a: (
      <>
        Head to{" "}
        <Link href="/share" className={faqLinkClass}>
          Share Resources
        </Link>{" "}
        to submit notes, syllabus, or past questions. Your contributions go live
        after admin review and help hundreds of PU students.
      </>
    ),
  },
  {
    q: "Is it free?",
    a: "Yes, PuNotes is and will always be 100% free for students. Our mission is accessible education for everyone.",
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
    a: `For direct file uploads, the maximum size is ${MAX_UPLOAD_SIZE_MB}MB. For Google Drive or Google Docs links, you can share files up to 100MB. Please compress large files or use Google Drive for bigger content.`,
  },
  {
    q: "Why is there a storage limit warning?",
    a: "We have limited storage space on our servers. Please only upload necessary files, avoid duplicates, and compress images before uploading. Every byte saved helps keep the platform sustainable.",
  },
  {
    q: "How long does it take for my submission to be approved?",
    a: "Submissions typically take 24–48 hours for review. Please be patient, our admin team reviews all contributions to ensure quality.",
  },
  {
    q: "Can I delete or edit my submissions?",
    a: (
      <>
        Currently, you cannot edit submissions once approved. If you need to
        remove duplicate or incorrect content, please contact an admin through
        the{" "}
        <Link href="/feedback" className={faqLinkClass}>
          Feedback page
        </Link>
        .
      </>
    ),
  },
  {
    q: "Can I ask for a resource that isn't on the site?",
    a: (
      <>
        Yes. Use the{" "}
        <Link href="/requests" className={faqLinkClass}>
          Requests page
        </Link>{" "}
        to ask for notes, syllabus, or past questions by branch and semester.
        Admins review requests and publish resources when they become
        available.
      </>
    ),
  },
  {
    q: "My file won't upload. What should I do?",
    a: `First, ensure your file is under ${MAX_UPLOAD_SIZE_MB}MB and in PDF or DOCX format. If you're still having issues, try using a Google Drive or Docs link instead. Clear your browser cache and try again.`,
  },
];

const eyebrow = "eyebrow text-primary";

export default async function AboutPage() {
  const stats = await getAboutStats();

  return (
    <div>
      {/* Hero */}
      <section className="frame-line-bottom relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-[calc(-1*var(--frame-pad))] left-[calc(-1*var(--frame-pad))] bg-[linear-gradient(to_right,var(--line)_1px,transparent_1px),linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] bg-[size:56px_56px] opacity-70 [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]"
        />
        <div className="relative mx-auto max-w-3xl px-1 py-16 text-center sm:py-20">
          <p className="eyebrow mb-5 inline-flex items-center gap-2 text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
            About PuNotes
          </p>
          <h1 className="mb-5 font-display text-4xl leading-[1.02] font-semibold tracking-[-0.025em] text-foreground sm:text-5xl md:text-6xl">
            Notes for every
            <br />
            <span className="text-primary">PU student.</span>
          </h1>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            A centralized hub for Purbanchal University notes, resources, and
            academic materials, built by students, for students.
          </p>
        </div>
      </section>

      {/* Stats */}
      <AboutStats stats={stats} />

      {/* Mission */}
      <section className="frame-line-bottom py-12 sm:py-16">
        <div className="mx-auto w-full max-w-4xl">
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
            <div>
              <p className={eyebrow}>Our Mission</p>
              <h2 className="mt-3 mb-4 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Open education, built by students.
              </h2>
              <p className="mb-6 text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
                We believe quality study resources should be accessible to
                everyone. PuNotes bridges the gap between students who have
                notes and students who need them, a collaborative space where
                knowledge flows freely.
              </p>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <GlobeIcon
                  data-icon="inline-start"
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <span>Open to all PU students</span>
              </div>
            </div>

            <div className="divide-y divide-line rounded-xl border border-border bg-card shadow-xs">
              {[
                {
                  icon: GraduationCapIcon,
                  title: "Academic Excellence",
                  desc: "Curated, verified content for every subject",
                },
                {
                  icon: UsersIcon,
                  title: "Community Driven",
                  desc: "Students helping students succeed",
                },
                {
                  icon: HeartIcon,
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
      <section className="frame-line-bottom py-12 sm:py-16">
        <div className="mx-auto w-full max-w-4xl">
          <div className="grid gap-10 sm:grid-cols-[12rem_1fr] sm:gap-12">
            <div className="flex items-start gap-5 sm:block">
              {/* eslint-disable-next-line @next/next/no-img-element -- GitHub CDN serves a pre-sized 224px avatar; avoids shipping the Next Image runtime */}
              <img
                src="https://avatars.githubusercontent.com/u/125626718?v=4&s=224"
                alt="Naresh Rajbanshi"
                width={112}
                height={112}
                loading="lazy"
                decoding="async"
                className="size-20 shrink-0 rounded-xl border border-border object-cover shadow-xs sm:size-28"
              />
              <div className="sm:mt-6">
                <p className={eyebrow}>Maintainer</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Computer Engineering
                  <br />
                  Purbanchal University
                </p>
              </div>
            </div>

            <div className="border-t border-line pt-8 sm:border-t-0 sm:border-l sm:border-line sm:pt-0 sm:pl-10">
              <p className="font-handwritten text-xl leading-none text-muted-foreground">
                student-run, always
              </p>
              <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Naresh Rajbanshi
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
                PuNotes exists so that no PU student has to hunt for notes the
                night before an exam. It stays free and shaped around
                what students actually need.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-5">
                <a
                  href="https://nareshrajbanshi.com.np"
                  target="_blank"
                  rel="author me noopener"
                  className="group inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-foreground underline decoration-line decoration-1 underline-offset-4 transition-colors duration-200 outline-none hover:text-primary hover:decoration-primary/40 focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  nareshrajbanshi.com.np
                  <ArrowUpRightIcon
                    className="size-3.5 text-muted-foreground transition-[color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </a>
                <a
                  href="https://github.com/f0rsakeN-afk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-foreground underline decoration-line decoration-1 underline-offset-4 transition-colors duration-200 outline-none hover:text-primary hover:decoration-primary/40 focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  GitHub
                  <ArrowUpRightIcon
                    className="size-3.5 text-muted-foreground transition-[color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </a>
                <Link
                  href="/share"
                  className="group inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline decoration-primary/30 decoration-1 underline-offset-4 transition-colors duration-200 outline-none hover:decoration-primary/60 focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  Share Resources
                  <ArrowRightIcon
                    className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto w-full max-w-4xl">
          <div className="mb-8">
            <p className={eyebrow}>FAQ</p>
            <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Common questions
            </h2>
          </div>
          <div className="w-full">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group border-b border-line last:border-b-0"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-lg border border-transparent py-3 text-left text-sm font-medium transition-colors duration-150 outline-none hover:text-primary focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
                  <span>{faq.q}</span>
                  <ChevronDownIcon
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="pt-0 pb-4 text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
