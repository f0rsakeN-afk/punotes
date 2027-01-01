"use client";

import { useEffect } from "react";

import { useFocusTarget } from "@/hooks/useFocusTarget";

/**
 * Isolated reader for the `?focus=<id>` deep link. Keeping this in its own
 * component lets listings stay server-rendered while this client-only
 * search-param hook lives behind a local Suspense boundary.
 */
export function FocusTargetSync({
  onFocus,
}: {
  onFocus: (id: string | null) => void;
}) {
  const focusId = useFocusTarget();

  useEffect(() => {
    onFocus(focusId);
  }, [focusId, onFocus]);

  return null;
}
