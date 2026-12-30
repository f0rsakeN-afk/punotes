import { describe, expect, test } from "bun:test";

import {
  getProfileInitials,
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
  toSafeUserSummary,
} from "@/lib/userProfile";

describe("sanitizeDisplayName", () => {
  test("trims, collapses whitespace, and strips control characters", () => {
    expect(sanitizeDisplayName("  Sita   Sharma\u0000 ")).toBe("Sita Sharma");
    expect(sanitizeDisplayName("सीता शर्मा")).toBe("सीता शर्मा");
  });

  test("rejects empty values and email-like display names", () => {
    expect(sanitizeDisplayName(null)).toBeNull();
    expect(sanitizeDisplayName(123)).toBeNull();
    expect(sanitizeDisplayName("   ")).toBeNull();
    expect(sanitizeDisplayName("sita@example.com")).toBeNull();
    expect(sanitizeDisplayName("Contact sita@example.com")).toBeNull();
  });

  test("caps very long names", () => {
    expect(sanitizeDisplayName("a".repeat(200))?.length).toBe(80);
  });
});

describe("sanitizeProfileImageUrl", () => {
  test("allows public HTTPS image URLs", () => {
    expect(
      sanitizeProfileImageUrl(
        "https://lh3.googleusercontent.com/a/avatar.png?size=96"
      )
    ).toBe("https://lh3.googleusercontent.com/a/avatar.png?size=96");
    expect(
      sanitizeProfileImageUrl("https://ik.imagekit.io/punotes/avatar.png")
    ).toBe("https://ik.imagekit.io/punotes/avatar.png");
    expect(
      sanitizeProfileImageUrl("https://example.com:443/avatar.png")
    ).toBe("https://example.com/avatar.png");
  });

  test("rejects unsafe protocols, credentials, local hosts, and IP literals", () => {
    for (const url of [
      "http://example.com/avatar.png",
      "javascript:alert(1)",
      "data:image/svg+xml,<svg onload=alert(1)>",
      "https://user:pass@example.com/avatar.png",
      "https://user@example.com/avatar.png",
      "https://localhost/avatar.png",
      "https://app.localhost/avatar.png",
      "https://printer/avatar.png",
      "https://printer.local/avatar.png",
      "https://printer.localdomain/avatar.png",
      "https://printer.internal/avatar.png",
      "https://127.0.0.1/avatar.png",
      "https://10.0.0.5/avatar.png",
      "https://169.254.169.254/latest/meta-data",
      "https://[::1]/avatar.png",
      "https://[::ffff:127.0.0.1]/avatar.png",
      "https://example.com:8443/avatar.png",
      "https://example.com/avatar.png\n",
      "https\t://example.com/avatar.png",
      "",
      null,
    ]) {
      expect(sanitizeProfileImageUrl(url)).toBeNull();
    }
  });
});

describe("profile summaries", () => {
  test("derives initials from display names only", () => {
    expect(getProfileInitials("Sita Sharma")).toBe("SS");
    expect(getProfileInitials("Sita")).toBe("SI");
    expect(getProfileInitials(null)).toBe("?");
    expect(getProfileInitials("sita@example.com")).toBe("?");
  });

  test("drops unsafe avatar URLs and falls back for missing names", () => {
    expect(
      toSafeUserSummary({
        displayName: " Sita Sharma ",
        profileImageUrl: "javascript:alert(1)",
      })
    ).toEqual({ displayName: "Sita Sharma", profileImageUrl: null });
    expect(
      toSafeUserSummary(
        { displayName: "sita@example.com", profileImageUrl: "data:text/html,x" },
        "Anonymous"
      )
    ).toEqual({ displayName: "Anonymous", profileImageUrl: null });
    expect(toSafeUserSummary(null)).toBeNull();
  });
});
