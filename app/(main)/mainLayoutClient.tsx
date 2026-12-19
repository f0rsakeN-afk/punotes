"use client";

import { TopHeader } from "@/components/shared/TopHeader";
import { FrameGutters } from "@/components/shared/FrameGutters";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import Footer from "@/components/shared/Footer";
import { MaintenanceBanner } from "@/components/shared/MaintenanceBanner";
import { KeyboardShortcuts } from "@/components/shared/KeyboardShortcuts";
import { InstallPrompt } from "@/components/common/InstallPrompt";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import axios from "axios";
import { cn } from "@/lib/utils";

const ReactQueryDevtools = dynamic(() => import("@tanstack/react-query-devtools").then(m => m.ReactQueryDevtools), { ssr: false });

function TrackPageView() {
  useEffect(() => {
    // Fire and forget - don't block UI
    axios.post("/api/analytics/track", {
      path: window.location.pathname,
      referrer: document.referrer,
    }).catch(() => {});
  }, []);

  return null;
}

export default function MainLayoutClient({
  children,
  isAdmin,
  initialUser,
}: {
  children: React.ReactNode;
  isAdmin?: boolean;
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
    (async () => {
      const { createAsyncStoragePersister } = await import("@tanstack/query-async-storage-persister");
      const { persistQueryClient: persist } = await import("@tanstack/react-query-persist-client");
      if (cancelled) return;
      const persister = createAsyncStoragePersister({ storage: window.localStorage });
      persist({
        queryClient,
        persister,
        maxAge: 1000 * 60 * 60 * 1,
        buster: "v1",
        dehydrateOptions: {
          shouldDehydrateQuery: (q) => q.queryKey[0] !== "favorites",
        },
      });
    })();
    return () => { cancelled = true; };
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
      <div id="top" className="relative z-10 flex min-h-screen flex-col">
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
        <Footer />
        <InstallPrompt />
      </div>
    </QueryClientProvider>
  );
}
