"use client";

export const THEME_STORAGE_KEY = "punotes_theme_mode";
export const THEME_MODE_EVENT = "punotes:theme-mode";

export type ThemeMode = "auto" | "light" | "dark";

let themeSwitchGeneration = 0;
let themeSwitchObserver: MutationObserver | null = null;
let themeSwitchFallback: number | null = null;
let themeSwitchFrame: number | null = null;

function cancelThemeSwitchFrame() {
  if (themeSwitchFrame !== null && typeof window !== "undefined") {
    window.cancelAnimationFrame(themeSwitchFrame);
    themeSwitchFrame = null;
  }
}

function finishThemeSwitch(root: HTMLElement, generation: number) {
  if (generation !== themeSwitchGeneration) return;

  themeSwitchObserver?.disconnect();
  themeSwitchObserver = null;
  if (themeSwitchFallback !== null) {
    window.clearTimeout(themeSwitchFallback);
    themeSwitchFallback = null;
  }

  // Keep transitions suppressed through the next two paints so every surface
  // renders its new tokens in the same frame.
  cancelThemeSwitchFrame();
  themeSwitchFrame = requestAnimationFrame(() => {
    themeSwitchFrame = requestAnimationFrame(() => {
      themeSwitchFrame = null;
      if (generation === themeSwitchGeneration) {
        root.removeAttribute("data-theme-switching");
      }
    });
  });
}

/**
 * Apply a theme change as one atomic paint.
 *
 * Components carry their own hover/press transition durations (140ms, 200ms,
 * 280ms), so letting the root class change normally makes parts of the page
 * animate between palettes at different speeds. The guard attribute disables
 * transitions until the new theme class has painted, then comes back off.
 */
export function applyThemeChange(apply: () => void) {
  if (typeof document === "undefined") {
    apply();
    return;
  }

  const root = document.documentElement;
  const generation = ++themeSwitchGeneration;

  themeSwitchObserver?.disconnect();
  if (themeSwitchFallback !== null) {
    window.clearTimeout(themeSwitchFallback);
    themeSwitchFallback = null;
  }
  if (themeSwitchFrame !== null) {
    window.cancelAnimationFrame(themeSwitchFrame);
    themeSwitchFrame = null;
  }

  root.setAttribute("data-theme-switching", "");
  // Flush styles while transitions are disabled so nothing starts an
  // interpolation from the previous palette.
  void window.getComputedStyle(root).backgroundColor;

  themeSwitchObserver = new MutationObserver(() =>
    finishThemeSwitch(root, generation)
  );
  themeSwitchObserver.observe(root, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });
  // If the requested theme matches the current one, no class mutation fires.
  themeSwitchFallback = window.setTimeout(
    () => finishThemeSwitch(root, generation),
    150
  );

  apply();
}

/**
 * Switch light/dark preference atomically. If the target palette is already
 * applied (for example after a keyboard shortcut and the toggle both react to
 * the same mode change), skip the guard so hover transitions stay live.
 */
export function applyThemePreference(
  setTheme: (theme: string) => void,
  next: "light" | "dark"
) {
  if (
    typeof document !== "undefined" &&
    document.documentElement.classList.contains(next)
  ) {
    setTheme(next);
    return;
  }
  applyThemeChange(() => setTheme(next));
}

export function readThemeMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "auto") {
      return saved;
    }
  } catch {
    // Storage can be unavailable in private or restricted contexts.
  }
  return "auto";
}

export function persistThemeMode(mode: ThemeMode) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Storage can be unavailable in private or restricted contexts.
  }
  window.dispatchEvent(
    new CustomEvent<ThemeMode>(THEME_MODE_EVENT, { detail: mode })
  );
}
