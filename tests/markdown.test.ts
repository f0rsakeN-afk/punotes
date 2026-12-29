import { describe, expect, test } from "bun:test";

import { sanitizeMarkdownUrl } from "@/lib/markdown";

describe("sanitizeMarkdownUrl", () => {
  test("allows safe absolute and relative links", () => {
    expect(sanitizeMarkdownUrl("https://drive.google.com/file/d/abc")).toBe(
      "https://drive.google.com/file/d/abc"
    );
    expect(sanitizeMarkdownUrl("http://example.com/a b")).toBe(
      "https://example.com/a%20b".replace("https", "http")
    );
    expect(sanitizeMarkdownUrl("mailto:help@example.com")).toBe(
      "mailto:help@example.com"
    );
    expect(sanitizeMarkdownUrl("tel:+977-9800000000")).toBe(
      "tel:+977-9800000000"
    );
    expect(sanitizeMarkdownUrl("/pdfs/notes")).toBe("/pdfs/notes");
    expect(sanitizeMarkdownUrl("notes/dsa")).toBe("notes/dsa");
    expect(sanitizeMarkdownUrl("#section")).toBe("#section");
    expect(sanitizeMarkdownUrl("?query=1")).toBe("?query=1");
  });

  test("trims whitespace and normalizes URL casing", () => {
    expect(sanitizeMarkdownUrl("  /pdfs  ")).toBe("/pdfs");
    expect(sanitizeMarkdownUrl("HTTPS://Example.COM/Path")).toBe(
      "https://example.com/Path"
    );
  });

  test("rejects dangerous schemes and obfuscation", () => {
    expect(sanitizeMarkdownUrl("javascript:alert(1)")).toBe("");
    expect(sanitizeMarkdownUrl("JaVaScRiPt:alert(1)")).toBe("");
    expect(sanitizeMarkdownUrl("data:text/html,<script>")).toBe("");
    expect(sanitizeMarkdownUrl("vbscript:msgbox(1)")).toBe("");
    expect(sanitizeMarkdownUrl("file:///etc/passwd")).toBe("");
    expect(sanitizeMarkdownUrl("java\nscript:alert(1)")).toBe("");
    expect(sanitizeMarkdownUrl("java\tscript:alert(1)")).toBe("");
    expect(sanitizeMarkdownUrl("javascript\u0000:alert(1)")).toBe("");
    expect(sanitizeMarkdownUrl("\\\u0000https://example.com")).toBe("");
  });

  test("rejects protocol-relative and backslash-crafted URLs", () => {
    expect(sanitizeMarkdownUrl("//evil.test/path")).toBe("");
    expect(sanitizeMarkdownUrl("\\\\evil.test/path")).toBe("");
    expect(sanitizeMarkdownUrl("https:\\\\evil.test")).toBe("");
    expect(sanitizeMarkdownUrl("https://example.com\\@evil.test")).toBe("");
  });

  test("rejects malformed URLs and empty values", () => {
    expect(sanitizeMarkdownUrl("")).toBe("");
    expect(sanitizeMarkdownUrl("   ")).toBe("");
    expect(sanitizeMarkdownUrl(null)).toBe("");
    expect(sanitizeMarkdownUrl(undefined)).toBe("");
    expect(sanitizeMarkdownUrl("https://[invalid")).toBe("");
  });

  test("image URLs only allow http(s)", () => {
    expect(sanitizeMarkdownUrl("https://ik.imagekit.io/a.png", "image")).toBe(
      "https://ik.imagekit.io/a.png"
    );
    expect(sanitizeMarkdownUrl("/local/image.png", "image")).toBe(
      "/local/image.png"
    );
    expect(sanitizeMarkdownUrl("mailto:x@y.com", "image")).toBe("");
    expect(sanitizeMarkdownUrl("data:image/png;base64,AAAA", "image")).toBe("");
    expect(sanitizeMarkdownUrl("javascript:alert(1)", "image")).toBe("");
  });
});
