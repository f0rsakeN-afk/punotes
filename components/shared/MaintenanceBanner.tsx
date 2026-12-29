"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangleIcon, XIcon } from "./ClientIcons";

import { Container } from "./Container";

const STORAGE_KEY = "punotes_maintenance_banner_dismissed";

export function MaintenanceBanner() {
  // Render on the server so the page height is correct on first paint. The
  // inline script in app/layout.tsx sets data-banner-dismissed before paint for
  // visitors who already dismissed it, and globals.css hides it from there.
  const [bannerOpen, setBannerOpen] = useState(true);

  const dismiss = () => {
    setBannerOpen(false);
    document.documentElement.setAttribute("data-banner-dismissed", "");
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      // Nothing to persist; the banner stays dismissed for this page view.
    }
  };

  if (!bannerOpen) return null;

  return (
    <div
      data-maintenance-banner=""
      className="relative bg-warning/10"
    >
      <Container className="relative flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 border-b border-warning/25 py-2 pr-12 text-center text-xs xl:border-x xl:border-line sm:text-sm">
        <span className="inline-flex min-w-[15.16rem] items-center gap-1.5 font-medium text-warning sm:min-w-[17.5rem]">
          <AlertTriangleIcon className="size-4 shrink-0" aria-hidden="true" />
          This site is no longer actively maintained.
        </span>
        <span className="text-muted-foreground">
          Help keep it alive by{" "}
          <Link
            href="/share"
            className="rounded-sm font-medium text-foreground underline underline-offset-2 transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            uploading notes
          </Link>
          .
        </span>
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={dismiss}
          className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <XIcon className="size-4" />
        </button>
      </Container>
    </div>
  );
}
