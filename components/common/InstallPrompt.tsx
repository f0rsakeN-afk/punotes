"use client";

import { useState, useEffect } from "react";
import { DownloadIcon, XIcon } from "@/components/shared/ClientIcons";
import { shellButtonClass } from "@/components/shared/shellStyles";

// Extend Window interface for beforeinstallprompt
declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if already dismissed
    const wasDismissed = localStorage.getItem("pwa_install_dismissed");
    if (wasDismissed) return;

    const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Show banner after a short delay to not be too aggressive
      setTimeout(() => setShowBanner(true), 5000);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === "accepted") {
      setShowBanner(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    setDismissed(true);
    localStorage.setItem("pwa_install_dismissed", Date.now().toString());
  };

  // Don't show if already dismissed or no install prompt available
  if (!deferredPrompt || dismissed || !showBanner) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-0 right-0 z-50 p-3 sm:p-4">
      <div className="pointer-events-auto mx-auto max-w-lg animate-in rounded-xl border border-border bg-popover p-4 shadow-lg fade-in-0 slide-in-from-bottom-2 duration-200 ease-[var(--motion-ease-standard)]">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <DownloadIcon className="size-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-sm font-semibold tracking-tight text-popover-foreground">Install PuNotes</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Add to your home screen for quick access and offline reading.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="-mr-1 -mt-1 grid size-7 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <XIcon className="size-4" />
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={handleInstall}
            className={shellButtonClass({ size: "sm", className: "flex-1" })}
          >
            Install
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className={shellButtonClass({ variant: "ghost", size: "sm" })}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
