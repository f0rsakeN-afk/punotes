"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { applyThemePreference, persistThemeMode } from "@/lib/theme";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function notifySuccess(
  message: ReactElement | string,
  options?: { duration?: number }
) {
  void import("react-hot-toast")
    .then(({ toast }) => toast.success(message, options))
    .catch(() => {});
}

const shortcuts: Array<{ keys: string; label: string }> = [
  { keys: "/", label: "Focus search" },
  { keys: "d", label: "Toggle dark mode" },
  { keys: "f", label: "Go to favorites" },
  { keys: "s", label: "Go to share" },
  { keys: "g h", label: "Go home" },
  { keys: "?", label: "Show shortcuts" },
];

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
  const pendingGRef = useRef(false);
  const gTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
        notifySuccess(
          `${nextTheme.charAt(0).toUpperCase() + nextTheme.slice(1)} mode`
        );
        return;
      }

      if (!plain) return;

      if (key === "/") {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>(
          'input[placeholder*="Search"]'
        );
        if (searchInput) {
          searchInput.focus();
        } else {
          router.push("/pdfs");
        }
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
        setHelpOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      clearPendingG();
    };
  }, [router, resolvedTheme, setTheme]);

  return (
    <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Move around PuNotes without leaving the keyboard.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5 text-sm">
          {shortcuts.map((shortcut) => (
            <div key={shortcut.keys} className="contents">
              <dt>
                <kbd className="inline-flex h-6 min-w-7 items-center justify-center rounded-md border border-border bg-muted/70 px-2 font-mono text-[11px] leading-none text-foreground">
                  {shortcut.keys}
                </kbd>
              </dt>
              <dd className="text-muted-foreground">{shortcut.label}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
