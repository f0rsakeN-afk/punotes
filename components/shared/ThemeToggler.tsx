"use client";

import * as React from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "./ClientIcons";
import { useTheme } from "next-themes";

import { shellButtonClass } from "@/components/shared/shellStyles";

const STORAGE_KEY = "punotes_theme_mode";

type ThemeMode = "auto" | "light" | "dark";

const LABELS: Record<ThemeMode, string> = {
  auto: "Auto (System)",
  light: "Light",
  dark: "Dark",
};

const NEXT_MODE: Record<ThemeMode, ThemeMode> = {
  auto: "light",
  light: "dark",
  dark: "auto",
};

export default function ThemeToggle() {
  const { setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [mode, setMode] = React.useState<ThemeMode>("auto");

  React.useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "auto") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode(saved);
    }
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!mounted) return;

    localStorage.setItem(STORAGE_KEY, mode);

    if (mode !== "auto") {
      setTheme(mode);
      return;
    }

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const applySystemTheme = () => setTheme(mql.matches ? "dark" : "light");
    applySystemTheme();
    mql.addEventListener("change", applySystemTheme);
    return () => mql.removeEventListener("change", applySystemTheme);
  }, [mode, mounted, setTheme]);

  if (!mounted) {
    return (
      <button
        type="button"
        aria-label="Toggle theme"
        className={shellButtonClass({
          variant: "ghost",
          size: "icon",
          className: "opacity-50",
        })}
        disabled
      >
        <SunIcon className="size-4" />
      </button>
    );
  }

  const nextMode = NEXT_MODE[mode];
  const Icon = mode === "auto" ? MonitorIcon : mode === "dark" ? MoonIcon : SunIcon;
  const label = `Theme: ${LABELS[mode]}. Switch to ${LABELS[nextMode].toLowerCase()}`;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => setMode(nextMode)}
      className={shellButtonClass({ variant: "ghost", size: "icon" })}
    >
      <Icon className="size-4" />
      <span className="sr-only">Current theme: {LABELS[mode]}</span>
    </button>
  );
}
