"use client";

import { TopHeader } from "@/components/shared/TopHeader";
import { FrameGutters } from "@/components/shared/FrameGutters";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { MaintenanceBanner } from "@/components/shared/MaintenanceBanner";
import { KeyboardShortcuts } from "@/components/shared/KeyboardShortcuts";
import { InstallPrompt } from "@/components/common/InstallPrompt";
import { AuthProvider } from "@/components/shared/AuthProvider";
import { joinClasses } from "@/components/shared/shellStyles";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

function normalizePathname(path: string): string {
  if (path.length <= 1) return path;
  return path.replace(/\/+$/, "") || "/";
}

function TrackPageView({ pathname }: { pathname: string }) {
  useEffect(() => {
    let sent = false;
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const win = window as IdleWindow;

    const cleanup = () => {
      window.removeEventListener("pagehide", onPageHide);
      if (
        idleId !== null &&
        typeof win.cancelIdleCallback === "function"
      ) {
        win.cancelIdleCallback(idleId);
        idleId = null;
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    function onPageHide() {
      send();
    }

    function send() {
      if (sent) return;
      sent = true;
      cleanup();

      // Fire and forget - don't block UI or pull an HTTP client into the chunk.
      const payload = JSON.stringify({
        path: pathname,
        referrer: document.referrer,
      });
      let beaconSent = false;
      if (typeof navigator.sendBeacon === "function") {
        beaconSent = navigator.sendBeacon(
          "/api/analytics/track",
          new Blob([payload], { type: "application/json" }),
        );
      }
      if (!beaconSent) {
        fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    }

    window.addEventListener("pagehide", onPageHide);

    // Defer analytics until the page is idle; pagehide flushes if the tab
    // closes/leaves before the idle callback runs.
    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(send, { timeout: 2500 });
    } else {
      timeoutId = setTimeout(send, 2500);
    }

    return () => {
      window.removeEventListener("pagehide", onPageHide);
      cleanup();
      // Flush the previous route when navigating client-side before idle.
      // StrictMode re-runs effects in dev for the same URL; don't double count.
      if (
        !sent &&
        normalizePathname(window.location.pathname) !==
          normalizePathname(pathname)
      ) {
        send();
      }
    };
  }, [pathname]);

  return null;
}

export default function MainLayoutClient({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <>
      <ScrollProgress />
      <KeyboardShortcuts />
      <TrackPageView pathname={pathname} />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:ring-2 focus:ring-ring/40 focus:outline-none"
      >
        Skip to content
      </a>
      <FrameGutters />
      <AuthProvider>
        <div id="top" className="relative z-10 flex min-h-dvh flex-col">
          <MaintenanceBanner />
          <TopHeader />
          <main
            id="main-content"
            className={joinClasses(
              "relative mx-auto w-full max-w-[var(--frame-max-w)] flex-1 px-[var(--frame-pad)] xl:border-x xl:border-line",
              isHome ? "py-0" : "py-8 sm:py-10 lg:py-12",
            )}
          >
            <div key={pathname} className="page-enter">
              {children}
            </div>
          </main>
          {footer}
          <InstallPrompt />
        </div>
      </AuthProvider>
    </>
  );
}
