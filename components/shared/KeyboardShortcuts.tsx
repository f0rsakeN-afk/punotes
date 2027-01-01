"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { applyThemePreference, persistThemeMode } from "@/lib/theme";
import { openSearchDialog } from "@/lib/searchEvents";
import { showSuccessToast } from "@/lib/toastClient";

const KeyboardShortcutsHelp = dynamic(
  () =>
    import("./KeyboardShortcutsHelp").then((mod) => mod.KeyboardShortcutsHelp),
  { ssr: false, loading: () => null }
);

function isEditableTarget(target: EventTarget | null) {
  if (target instanceof HTMLInputElement) return true;
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  return false;
}

function isInsideDialog(target: EventTarget | null) {
  return (
    target instanceof Element &&
    target.closest('[role="dialog"], [role="alertdialog"]') !== null
  );
}

export function KeyboardShortcuts() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpMounted, setHelpMounted] = useState(false);
  const pendingGRef = useRef(false);
  const gTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleHelpOpenChange = useCallback((open: boolean) => {
    setHelpOpen(open);
  }, []);

  useEffect(() => {
    const clearPendingG = () => {
      pendingGRef.current = false;
      if (gTimerRef.current !== null) {
        clearTimeout(gTimerRef.current);
        gTimerRef.current = null;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.isComposing) return;
      if (isEditableTarget(e.target) || isInsideDialog(e.target)) return;

      const key = e.key.toLowerCase();
      const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
      const isThemeShortcut =
        (plain && key === "d") ||
        ((e.metaKey || e.ctrlKey) && e.shiftKey && key === "d");

      if (pendingGRef.current && plain) {
        clearPendingG();
        if (key === "h") {
          e.preventDefault();
          router.push("/");
          return;
        }
      }

      if (isThemeShortcut) {
        e.preventDefault();
        const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
        applyThemePreference(setTheme, nextTheme);
        persistThemeMode(nextTheme);
        showSuccessToast(
          `${nextTheme.charAt(0).toUpperCase() + nextTheme.slice(1)} mode`
        );
        return;
      }

      if (!plain) return;

      if (key === "/") {
        e.preventDefault();
        openSearchDialog();
        return;
      }

      if (key === "f") {
        e.preventDefault();
        router.push("/favorites");
        return;
      }

      if (key === "s") {
        e.preventDefault();
        router.push("/share");
        return;
      }

      if (key === "g") {
        clearPendingG();
        pendingGRef.current = true;
        gTimerRef.current = setTimeout(() => {
          pendingGRef.current = false;
          gTimerRef.current = null;
        }, 1000);
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        setHelpMounted(true);
        setHelpOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      clearPendingG();
    };
  }, [router, resolvedTheme, setTheme]);

  if (!helpMounted) return null;

  return (
    <KeyboardShortcutsHelp
      open={helpOpen}
      onOpenChange={handleHelpOpenChange}
    />
  );
}
