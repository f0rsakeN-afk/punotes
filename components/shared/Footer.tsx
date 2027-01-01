import Link from "next/link";
import { ArrowUpIcon } from "./ClientIcons";

import { Container } from "./Container";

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
      aria-hidden="true"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

const resources = [
  { title: "Browse Notes", href: "/pdfs" },
  { title: "Browse by Subject", href: "/subjects" },
  { title: "Syllabus", href: "/syllabus" },
  { title: "Past Questions", href: "/pyqs" },
  { title: "Share Resources", href: "/share" },
  { title: "Request a Resource", href: "/requests" },
];

const company = [
  { title: "About", href: "/about" },
  { title: "Feedback", href: "/feedback" },
  { title: "Analytics", href: "/analytics" },
  { title: "Changelog", href: "/changelog" },
];

const legal = [
  { title: "Terms", href: "/terms" },
  { title: "Privacy", href: "/privacy" },
];

const linkClass =
  "inline-flex min-h-11 items-center rounded-sm text-sm text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-8";

const footerInner = "mx-auto w-full";

export default function Footer() {
  return (
    <footer className="relative">
      <Container className="border-y border-line bg-muted/25 xl:border-x xl:border-line">
        {/* Closing strip: who this is for, and a compact route back up. */}
        <div className="frame-line-bottom">
          <div
            className={`${footerInner} flex items-center justify-between gap-3 py-5 sm:gap-6 sm:py-6`}
          >
            <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
              <span
                aria-hidden="true"
                className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 ring-1 ring-primary/15 ring-inset"
              >
                <span className="size-1.5 rounded-full bg-primary" />
              </span>
              <div className="min-w-0">
                <p className="font-heading text-[13px] leading-5 font-semibold tracking-tight text-foreground sm:text-sm">
                  Free and community-maintained
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Built for Purbanchal University students.
                </p>
              </div>
            </div>
            <a
              href="#top"
              aria-label="Back to top"
              className="group inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-medium text-foreground shadow-2xs transition-[border-color,color,box-shadow] duration-200 outline-none hover:border-primary/40 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40 sm:h-10 sm:w-auto sm:gap-2.5 sm:pr-1.5 sm:pl-4"
            >
              <span className="hidden sm:inline">Back to top</span>
              <span className="grid size-7 place-items-center rounded-full bg-muted text-muted-foreground transition-colors duration-200 group-hover:bg-primary/10 group-hover:text-primary">
                <ArrowUpIcon
                  className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
            </a>
          </div>
        </div>

        {/* Main grid */}
        <div
          className={`${footerInner} grid grid-cols-2 gap-x-6 gap-y-8 py-8 sm:grid-cols-3 sm:gap-x-8 sm:py-10 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] md:gap-x-6 md:gap-y-0 lg:gap-x-10 lg:py-12`}
        >
          {/* Brand column */}
          <div className="col-span-2 sm:col-span-3 md:col-span-1">
            <div className="flex flex-col items-start sm:flex-row sm:items-center sm:gap-5 md:flex-col md:items-start md:gap-0">
              <Link
                href="/"
                className="mb-3 inline-flex min-h-11 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/40 sm:mb-0 sm:min-h-0 sm:shrink-0 md:mb-4"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized 1 KB static logo avoids shipping the Next Image runtime */}
                <img
                  src="/logo-64.webp"
                  width={64}
                  height={41}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-7 object-contain"
                />
                <span className="font-heading text-base font-semibold tracking-tight">
                  PuNotes
                </span>
              </Link>
              <p className="mb-5 max-w-sm text-sm leading-relaxed text-muted-foreground sm:mb-0 sm:min-w-0 sm:flex-1 md:mb-5 md:max-w-xs md:flex-none">
                Free academic resources for Purbanchal University students.
                Notes, syllabus, and past questions, all in one place.
              </p>
              <a
                href="https://github.com/f0rsakeN-afk/punotes"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PuNotes on GitHub"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-2xs transition-colors outline-none hover:border-primary/40 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40 sm:size-10"
              >
                <GithubIcon className="size-4" />
              </a>
            </div>
          </div>

          {/* Resources */}
          <div>
            <h2 className="eyebrow mb-3 text-muted-foreground">Resources</h2>
            <ul className="space-y-0.5">
              {resources.map(({ title, href }) => (
                <li key={title}>
                  <Link href={href} className={linkClass}>
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* More */}
          <div>
            <h2 className="eyebrow mb-3 text-muted-foreground">More</h2>
            <ul className="space-y-0.5">
              {company.map(({ title, href }) => (
                <li key={title}>
                  <Link href={href} className={linkClass}>
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div className="col-span-2 sm:col-span-1">
            <h2 className="eyebrow mb-3 text-muted-foreground">Legal</h2>
            <ul className="flex flex-wrap gap-x-6 gap-y-0.5 sm:flex-col sm:gap-x-0">
              {legal.map(({ title, href }) => (
                <li key={title}>
                  <Link href={href} className={linkClass}>
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="frame-line-top">
          <div
            className={`${footerInner} flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-6 sm:py-6`}
          >
            <p>
              &copy; {new Date().getFullYear()} PuNotes. Built with care by PU
              students.
            </p>
            <p>
              Made by{" "}
              <a
                href="https://nareshrajbanshi.com.np"
                target="_blank"
                rel="author noopener"
                className="inline-flex min-h-11 items-center rounded-sm font-medium text-foreground transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-0"
              >
                Naresh Rajbanshi
              </a>{" "}
              &middot;{" "}
              <a
                href="https://github.com/f0rsakeN-afk"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 sm:min-h-0"
              >
                GitHub
              </a>{" "}
              &middot; Open source
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
