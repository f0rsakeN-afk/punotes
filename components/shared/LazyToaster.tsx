"use client";

import { useEffect, useState, type ComponentType } from "react";

type ToasterComponent = ComponentType;

let toasterPromise: Promise<{ default: ToasterComponent }> | null = null;

function loadToaster() {
  if (!toasterPromise) {
    toasterPromise = import("./ToasterMount").catch((error) => {
      toasterPromise = null;
      throw error;
    });
  }
  return toasterPromise;
}

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number }
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * react-hot-toast is only needed once a toast is actually shown. Mounting the
 * Toaster on idle / first interaction keeps it off the initial script list;
 * the toast store holds any message triggered before the module resolves.
 */
export function LazyToaster() {
  const [Toaster, setToaster] = useState<ToasterComponent | null>(null);

  useEffect(() => {
    let active = true;
    let started = false;
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const win = window as IdleWindow;
    const events = ["pointerdown", "keydown", "touchstart"] as const;

    const cleanup = () => {
      for (const event of events) {
        window.removeEventListener(event, trigger);
      }
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) clearTimeout(timeoutId);
    };

    function trigger() {
      if (started) return;
      started = true;
      cleanup();
      loadToaster()
        .then((mod) => {
          if (active) setToaster(() => mod.default);
        })
        .catch(() => {});
    }

    for (const event of events) {
      window.addEventListener(event, trigger, { passive: true });
    }

    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(trigger, { timeout: 3000 });
    } else {
      timeoutId = setTimeout(trigger, 2000);
    }

    return () => {
      active = false;
      cleanup();
    };
  }, []);

  return Toaster ? <Toaster /> : null;
}
