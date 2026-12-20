"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangleIcon, XIcon } from "./ClientIcons";

import { Container } from "./Container";

const STORAGE_KEY = "punotes_maintenance_banner_dismissed";

export function MaintenanceBanner() {
  const [bannerOpen, setBannerOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const dismissed = localStorage.getItem(STORAGE_KEY);
    if (!dismissed) {
      setBannerOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (bannerOpen) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    }
  }, [bannerOpen, mounted]);

  if (!mounted || !bannerOpen) return null;

  return (
    <div className="relative bg-warning/10">
      <Container className="relative flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 border-b border-warning/25 py-2 pr-12 text-center text-xs xl:border-x xl:border-line sm:text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium text-warning">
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
          onClick={() => setBannerOpen(false)}
          className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <XIcon className="size-4" />
        </button>
      </Container>
    </div>
  );
}
