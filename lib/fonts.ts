import localFont from "next/font/local";

/**
 * Self-hosted, subsetted fonts shared with the portfolio.
 *
 * - `hanken-grotesk-latin.woff2` is the single variable sans (400-900) used
 *   for body copy, headings and display type. Trimmed to latin and 13 KB, so
 *   it stays off the critical-path budget.
 * - `caveat-latin.woff2` is the handwritten accent, pinned to weight 400 and
 *   not preloaded so it never competes with the LCP font.
 */
export const hankenGrotesk = localFont({
  src: "../app/fonts/hanken-grotesk-latin.woff2",
  weight: "400 900",
  style: "normal",
  display: "swap",
  variable: "--font-hanken-grotesk",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
});

export const caveat = localFont({
  src: "../app/fonts/caveat-latin.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: false,
  variable: "--font-caveat",
  fallback: ["cursive"],
});
