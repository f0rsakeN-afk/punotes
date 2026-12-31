"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const HIGHLIGHT_DURATION_MS = 2800;

export function resourceElementId(id: string): string {
  return `resource-${id}`;
}

/**
 * Reads `?focus=<id>` from a deep link, highlights and scrolls the matching
 * resource card into view, then removes the param from the URL so refreshes
 * and shares don't re-trigger the highlight.
 */
export function useFocusTarget(): string | null {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const focusId = searchParams.get("focus");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const handledRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!focusId) {
      handledRef.current = null;
      return;
    }
    if (handledRef.current === focusId) return;
    handledRef.current = focusId;

    setHighlightId(focusId);

    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(resourceElementId(focusId));
      if (!target) return;
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });
    });

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setHighlightId((current) => (current === focusId ? null : current));
    }, HIGHLIGHT_DURATION_MS);

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("focus");
    const query = nextParams.toString();
    const base = pathname || window.location.pathname;
    window.history.replaceState(
      window.history.state,
      "",
      query ? `${base}?${query}` : base
    );

    return () => cancelAnimationFrame(frame);
  }, [focusId, pathname, searchParams]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  return highlightId;
}
