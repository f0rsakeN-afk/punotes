"use client";

import { TopHeader } from "@/components/shared/TopHeader";
import { FrameGutters } from "@/components/shared/FrameGutters";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { MaintenanceBanner } from "@/components/shared/MaintenanceBanner";
import { KeyboardShortcuts } from "@/components/shared/KeyboardShortcuts";
import { InstallPrompt } from "@/components/common/InstallPrompt";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

const ReactQueryDevtools = dynamic(() => import("@tanstack/react-query-devtools").then(m => m.ReactQueryDevtools), { ssr: false });

function TrackPageView() {
  useEffect(() => {
    // Fire and forget - don't block UI or pull an HTTP client into the chunk.
    const payload = JSON.stringify({
      path: window.location.pathname,
      referrer: document.referrer,
    });
    let sent = false;
    if (typeof navigator.sendBeacon === "function") {
      sent = navigator.sendBeacon(
        "/api/analytics/track",
        new Blob([payload], { type: "application/json" })
      );
    }
    if (!sent) {
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  }, []);

  return null;
}

export default function MainLayoutClient({
  children,
  isAdmin,
  initialUser,
  footer,
}: {
  children: React.ReactNode;
  isAdmin?: boolean;
  footer?: React.ReactNode;
  initialUser?: {
    displayName: string | null;
    primaryEmail: string | null;
    profileImageUrl: string | null;
  } | null;
}) {
  const pathname = usePathname();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 60,
            gcTime: 1000 * 60 * 10,
            retry: 1,
          },
        },
      })
  );
  const isHome = pathname === "/";

  useEffect(() => {
    let cancelled = false;
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const initPersistence = async () => {
      const [{ createAsyncStoragePersister }, { persistQueryClient: persist }] =
        await Promise.all([
          import("@tanstack/query-async-storage-persister"),
          import("@tanstack/react-query-persist-client"),
        ]);
      if (cancelled) return;
      const persister = createAsyncStoragePersister({
        storage: window.localStorage,
      });
      persist({
        queryClient,
        persister,
        maxAge: 1000 * 60 * 60 * 1,
        buster: "v1",
        dehydrateOptions: {
          shouldDehydrateQuery: (q) => q.queryKey[0] !== "favorites",
        },
      });
    };

    const win = window as Window & {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number }
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(() => void initPersistence(), {
        timeout: 2500,
      });
    } else {
      timeoutId = setTimeout(() => void initPersistence(), 1500);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="top-right" />
      )}
      <ScrollProgress />
      <KeyboardShortcuts />
      <TrackPageView />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:ring-2 focus:ring-ring/40 focus:outline-none"
      >
        Skip to content
      </a>
      <FrameGutters />
      <div id="top" className="relative z-10 flex min-h-dvh flex-col">
        <MaintenanceBanner />
        <TopHeader isAdmin={isAdmin} initialUser={initialUser} />
        <main
          id="main-content"
          className={cn(
            "relative mx-auto w-full max-w-[var(--frame-max-w)] flex-1 px-[var(--frame-pad)] xl:border-x xl:border-line",
            isHome ? "py-0" : "py-8 sm:py-10 lg:py-12"
          )}
        >
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>
        {footer}
        <InstallPrompt />
      </div>
    </QueryClientProvider>
  );
}
