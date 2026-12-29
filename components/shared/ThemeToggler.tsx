"use client";

import * as React from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "./ClientIcons";
import { useTheme } from "next-themes";

import { shellButtonClass } from "@/components/shared/shellStyles";
import {
  applyThemePreference,
  persistThemeMode,
  readThemeMode,
  THEME_MODE_EVENT,
  THEME_STORAGE_KEY,
  type ThemeMode,
} from "@/lib/theme";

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

const subscribeMounted = () => () => {};
const getMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;

function subscribeMode(onChange: () => void) {
  const onModeChange = (event: Event) => {
    const next = (event as CustomEvent<ThemeMode>).detail;
    if (next === "light" || next === "dark" || next === "auto") {
      onChange();
    }
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) onChange();
  };

  window.addEventListener(THEME_MODE_EVENT, onModeChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_MODE_EVENT, onModeChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getModeSnapshot = () => readThemeMode();
const getServerModeSnapshot = (): ThemeMode => "auto";

export default function ThemeToggle() {
  const { setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    subscribeMounted,
    getMountedSnapshot,
    getServerMountedSnapshot
  );
  const mode = React.useSyncExternalStore(
    subscribeMode,
    getModeSnapshot,
    getServerModeSnapshot
  );

  React.useEffect(() => {
    if (!mounted) return;

    const applyTheme = (next: "light" | "dark") => {
      applyThemePreference(setTheme, next);
    };

    if (mode !== "auto") {
      applyTheme(mode);
      return;
    }

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const applySystemTheme = () => applyTheme(mql.matches ? "dark" : "light");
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
      onClick={() => persistThemeMode(nextMode)}
      className={shellButtonClass({ variant: "ghost", size: "icon" })}
    >
      <Icon className="size-4" />
      <span className="sr-only">Current theme: {LABELS[mode]}</span>
    </button>
  );
}
