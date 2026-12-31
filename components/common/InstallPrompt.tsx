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

const DISMISSED_KEY = "pwa_install_dismissed";
const PROMPT_DELAY_MS = 5000;

function readDismissed(): boolean {
  try {
    return Boolean(window.localStorage.getItem(DISMISSED_KEY));
  } catch {
    // Storage can be unavailable in privacy-restricted contexts.
    return false;
  }
}

function persistDismissed(): void {
  try {
    window.localStorage.setItem(DISMISSED_KEY, Date.now().toString());
  } catch {
    // Ignore storage failures; the in-memory dismissed state still hides it.
  }
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Skip surfaces already running as an installed app.
    try {
      if (window.matchMedia("(display-mode: standalone)").matches) return;
    } catch {
      // Ignore matchMedia failures in older/synthetic environments.
    }
    if (readDismissed()) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const clearTimer = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const handleBeforeInstallPrompt = (event: BeforeInstallPromptEvent) => {
      event.preventDefault();
      setDeferredPrompt(event);
      clearTimer();
      timer = setTimeout(() => {
        timer = null;
        setShowBanner(true);
      }, PROMPT_DELAY_MS);
    };

    const handleInstalled = () => {
      clearTimer();
      setShowBanner(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      clearTimer();
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setShowBanner(false);
      setDeferredPrompt(null);
      if (outcome === "accepted") {
        persistDismissed();
      }
    } catch {
      // Prompt can only be shown once; hide it if the browser rejects it.
      setShowBanner(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    setDismissed(true);
    persistDismissed();
  };

  if (!deferredPrompt || dismissed || !showBanner) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed right-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] left-0 z-40 p-3 sm:p-4">
      <div className="pointer-events-auto mx-auto max-w-lg animate-in rounded-xl border border-border bg-popover p-4 shadow-lg duration-200 ease-[var(--motion-ease-standard)] fade-in-0 slide-in-from-bottom-2">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
          >
            <DownloadIcon className="size-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-sm font-semibold tracking-tight text-popover-foreground">
              Install PuNotes
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Add to your home screen for quick access and offline reading.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="-mt-1 -mr-1 grid size-11 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 sm:size-9"
          >
            <XIcon className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={handleInstall}
            className={shellButtonClass({ size: "sm", className: "h-11 flex-1 sm:h-9" })}
          >
            Install
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className={shellButtonClass({ variant: "ghost", size: "sm", className: "h-11 sm:h-9" })}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
