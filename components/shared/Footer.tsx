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
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

const resources = [
  { title: "Browse Notes", href: "/pdfs" },
  { title: "Syllabus", href: "/syllabus" },
  { title: "Past Questions", href: "/pyqs" },
  { title: "Share Resources", href: "/share" },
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
  "rounded-sm text-sm text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

export default function Footer() {
  return (
    <footer className="relative">
      <Container className="border-y border-line bg-muted/25 py-12 xl:border-x xl:border-line lg:py-16">
        {/* Utility row: who runs this, and a clear way back up. */}
        <div className="frame-line-bottom mb-10 flex flex-col gap-4 pb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
            />
            <div>
              <p className="text-sm font-medium text-foreground">
                Free and community-maintained
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Built for Purbanchal University students.
              </p>
            </div>
          </div>
          <a
            href="#top"
            className="group inline-flex h-11 w-full items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground shadow-2xs transition-colors duration-200 outline-none hover:border-primary/40 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40 sm:h-9 sm:w-auto sm:justify-center sm:gap-2.5 sm:pr-1.5"
          >
            Back to top
            <span className="grid size-7 place-items-center rounded-md bg-muted text-muted-foreground transition-colors duration-200 group-hover:bg-primary/10 group-hover:text-primary sm:size-6">
              <ArrowUpIcon
                className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </span>
          </a>
        </div>

        {/* Main grid */}
        <div className="mb-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 md:grid-cols-12">
          {/* Brand column */}
          <div className="col-span-2 sm:col-span-3 md:col-span-4">
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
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
            <p className="mb-5 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Free academic resources for Purbanchal University students. Notes,
              syllabus, and past questions, all in one place.
            </p>
            <a
              href="https://github.com/f0rsakeN-afk/punotes"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PuNotes on GitHub"
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-2xs transition-colors outline-none hover:border-primary/40 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <GithubIcon className="size-4" />
            </a>
          </div>

          {/* Resources */}
          <div className="md:col-span-3 md:col-start-6">
            <h2 className="eyebrow mb-4 text-muted-foreground">
              Resources
            </h2>
            <ul className="space-y-3">
              {resources.map(({ title, href }) => (
                <li key={title}>
                  <Link href={href} className={linkClass}>
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div className="md:col-span-2">
            <h2 className="eyebrow mb-4 text-muted-foreground">
              Company
            </h2>
            <ul className="space-y-3">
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
          <div className="col-span-2 sm:col-span-1 md:col-span-2">
            <h2 className="eyebrow mb-4 text-muted-foreground">
              Legal
            </h2>
            <ul className="flex flex-wrap gap-x-6 gap-y-3 sm:flex-col sm:gap-x-0">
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
        <div className="frame-line-top flex flex-col items-start justify-between gap-3 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} PuNotes. Built with care by PU
            students.
          </p>
          <p className="text-xs text-muted-foreground">
            Made by{" "}
            <a
              href="https://nareshrajbanshi.com.np"
              target="_blank"
              rel="author noopener"
              className="rounded-sm font-medium text-foreground transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              Naresh Rajbanshi
            </a>{" "}
            &middot;{" "}
            <a
              href="https://github.com/f0rsakeN-afk"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              GitHub
            </a>{" "}
            &middot; Open source
          </p>
        </div>
      </Container>
    </footer>
  );
}
