/**
 * Copy text with the async Clipboard API when available, falling back to a
 * temporary textarea for older browsers or non-secure contexts. Returns
 * whether the copy succeeded so callers can show real failure feedback.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === "undefined") return false;

  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied or document not focused; try the legacy path.
    }
  }

  const textarea = document.createElement("textarea");
  const activeElement = document.activeElement;
  const previousFocus =
    typeof HTMLElement !== "undefined" && activeElement instanceof HTMLElement
      ? activeElement
      : null;
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.setAttribute("aria-hidden", "true");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);

  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}
