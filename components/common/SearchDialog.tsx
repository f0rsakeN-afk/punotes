"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { OPEN_SEARCH_EVENT } from "@/lib/searchEvents";

type SearchDialogPanelComponent = ComponentType<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>;

let panelPromise: Promise<SearchDialogPanelComponent> | null = null;

function loadSearchDialogPanel() {
  if (!panelPromise) {
    panelPromise = import("./SearchDialogPanel")
      .then((mod) => mod.SearchDialogPanel)
      .catch((error) => {
        panelPromise = null;
        throw error;
      });
  }
  return panelPromise;
}

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number }
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

export function SearchDialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [Panel, setPanel] = useState<SearchDialogPanelComponent | null>(null);
  const mountedRef = useRef(true);
  const requestedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Load the panel module once idle so the first open is instant without
  // keeping result rendering and fetch logic in the header's initial chunk.
  const prefetchPanel = useCallback(() => {
    if (requestedRef.current) return;
    requestedRef.current = true;
    void loadSearchDialogPanel()
      .then((Component) => {
        if (mountedRef.current) setPanel(() => Component);
      })
      .catch(() => {
        requestedRef.current = false;
      });
  }, []);

  useEffect(() => {
    const win = window as IdleWindow;
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(prefetchPanel, { timeout: 2500 });
    } else {
      timeoutId = setTimeout(prefetchPanel, 1200);
    }

    return () => {
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [prefetchPanel]);

  // Listen for Cmd+K / Ctrl+K. Toggle so the same shortcut closes the dialog,
  // and don't stack search on top of another open dialog.
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (
          !open &&
          document.querySelector('[role="dialog"], [role="alertdialog"]')
        ) {
          return;
        }
        e.preventDefault();
        prefetchPanel();
        setOpen((current) => !current);
      }
    };
    const handleOpenSearch = () => {
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return;
      }
      prefetchPanel();
      setOpen(true);
    };
    window.addEventListener("keydown", handleKeydown);
    window.addEventListener(OPEN_SEARCH_EVENT, handleOpenSearch);
    return () => {
      window.removeEventListener("keydown", handleKeydown);
      window.removeEventListener(OPEN_SEARCH_EVENT, handleOpenSearch);
    };
  }, [open, prefetchPanel]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) prefetchPanel();
      setOpen(nextOpen);
    },
    [prefetchPanel]
  );

  return (
    <>
      <span
        className="contents"
        onClick={() => handleOpenChange(true)}
        onPointerEnter={prefetchPanel}
        onFocusCapture={prefetchPanel}
        onTouchStart={prefetchPanel}
      >
        {children}
      </span>
      {Panel ? (
        <Panel open={open} onOpenChange={handleOpenChange} />
      ) : null}
    </>
  );
}
