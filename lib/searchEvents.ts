export const OPEN_SEARCH_EVENT = "punotes:open-search";

export function openSearchDialog() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}
