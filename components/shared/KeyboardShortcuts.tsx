"use client";

import { useEffect, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { applyThemePreference, persistThemeMode } from "@/lib/theme";

function notifySuccess(
  message: ReactElement | string,
  options?: { duration?: number }
) {
  void import("react-hot-toast")
    .then(({ toast }) => toast.success(message, options))
    .catch(() => {});
}

export function KeyboardShortcuts() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    let lastPressed: string | null = null;
    let lastTime = 0;

    const isEditableTarget = (target: EventTarget | null) => {
      if (target instanceof HTMLInputElement) return true;
      if (target instanceof HTMLTextAreaElement) return true;
      if (target instanceof HTMLSelectElement) return true;
      if (target instanceof HTMLElement && target.isContentEditable) return true;
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in input/textarea/select/contenteditable
      if (isEditableTarget(e.target)) {
        return;
      }

      const now = Date.now();
      const key = e.key.toLowerCase();

      // Prevent repeated triggers from key repeat
      if (key === lastPressed && now - lastTime < 300) return;
      lastPressed = key;
      lastTime = now;

      // '/' - Focus search
      if (key === "/") {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>('input[placeholder*="Search"]');
        if (searchInput) {
          searchInput.focus();
        } else {
          router.push("/pdfs");
        }
      }

      // 'd' or Cmd/Ctrl+Shift+D - Toggle dark mode (ignores form fields via guard above)
      const isThemeToggle =
        (key === "d" && !e.ctrlKey && !e.metaKey && !e.altKey) ||
        (key.toLowerCase() === "d" && (e.metaKey || e.ctrlKey) && e.shiftKey);
      if (isThemeToggle) {
        e.preventDefault();
        const newTheme = theme === "dark" ? "light" : "dark";
        applyThemePreference(setTheme, newTheme);
        persistThemeMode(newTheme);
        notifySuccess(`${newTheme.charAt(0).toUpperCase() + newTheme.slice(1)} mode`);
      }

      // 'f' - Go to favorites
      if (key === "f" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        router.push("/favorites");
      }

      // 's' - Go to share
      if (key === "s" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        router.push("/share");
      }

      // 'g h' - Go home
      if (key === "g") {
        const handleNext = (e2: KeyboardEvent) => {
          if (isEditableTarget(e2.target)) return;
          if (e2.key.toLowerCase() === "h") {
            e2.preventDefault();
            router.push("/");
            document.removeEventListener("keydown", handleNext);
          }
        };
        document.addEventListener("keydown", handleNext);
        setTimeout(() => document.removeEventListener("keydown", handleNext), 1000);
      }

      // '?' - Show shortcuts help
      if (key === "?") {
        e.preventDefault();
        notifySuccess(
          <div className="text-sm">
            <p className="font-medium mb-2">Keyboard Shortcuts</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>/</span><span>Focus search</span>
              <span>d</span><span>Toggle dark mode</span>
              <span>f</span><span>Go to favorites</span>
              <span>s</span><span>Go to share</span>
              <span>g h</span><span>Go home</span>
              <span>?</span><span>Show shortcuts</span>
            </div>
          </div>,
          { duration: 5000 }
        );
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [router, theme, setTheme]);

  return null;
}
