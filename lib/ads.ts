// Google AdSense configuration.
//
// The publisher default comes from public/ads.txt so the on-page client and
// the authorized seller record can never drift apart. Override it with
// NEXT_PUBLIC_ADSENSE_CLIENT if the account changes.

export const DEFAULT_ADSENSE_CLIENT = "ca-pub-6273741238424040";

type AdPlacement = "home" | "listing" | "article";

const SLOT_ENV: Record<AdPlacement, string | undefined> = {
  home: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME,
  listing: process.env.NEXT_PUBLIC_ADSENSE_SLOT_LISTING,
  article: process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE,
};

export function normalizeAdSenseClient(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return DEFAULT_ADSENSE_CLIENT;

  const digits = value.replace(/^(ca-)?pub-/, "");
  if (/^\d+$/.test(digits)) {
    return `ca-pub-${digits}`;
  }

  return DEFAULT_ADSENSE_CLIENT;
}

export function getAdSenseClient(): string {
  return normalizeAdSenseClient(process.env.NEXT_PUBLIC_ADSENSE_CLIENT);
}

/**
 * Returns a configured manual ad-unit slot ID for a placement, or `null` when
 * no valid slot has been configured. We never render placeholder ad units.
 */
export function getAdSenseSlot(placement: AdPlacement): string | null {
  const raw = SLOT_ENV[placement]?.trim();
  if (!raw || !/^\d{6,}$/.test(raw)) return null;
  return raw;
}
