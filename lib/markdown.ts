const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const SCHEME_PATTERN = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;

const ALLOWED_SCHEMES: Record<"link" | "image", readonly string[]> = {
  link: ["http", "https", "mailto", "tel"],
  image: ["http", "https"],
};

/**
 * Sanitize a URL parsed from markdown before it is rendered into an href/src.
 * Allows vetted absolute schemes plus same-origin relative URLs, and returns
 * an empty string for anything else (javascript:, data:, protocol-relative
 * URLs, control-character obfuscation, etc.).
 */
export function sanitizeMarkdownUrl(
  url: string | null | undefined,
  kind: "link" | "image" = "link"
): string {
  const value = (url ?? "").trim();
  if (!value) return "";
  if (CONTROL_CHARS.test(value)) return "";
  if (value.includes("\\")) return "";
  if (value.startsWith("//")) return "";

  const schemeMatch = value.match(SCHEME_PATTERN);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (!ALLOWED_SCHEMES[kind].includes(scheme)) return "";
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== `${scheme}:`) return "";
      return parsed.toString();
    } catch {
      return "";
    }
  }

  return value;
}
