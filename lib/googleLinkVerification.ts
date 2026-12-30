import { parseGoogleLink, type GoogleLink } from "@/utils/googleDrive";

const VERIFY_TIMEOUT_MS = 8000;
const VERIFIER_USER_AGENT = "Mozilla/5.0 (compatible; PuNotesLinkVerifier/1.0)";

export const GOOGLE_LINK_MESSAGES = {
  invalid: "Enter a valid Google Drive, Docs, Sheets, or Slides link.",
  inaccessible:
    'This Google link is not publicly accessible. Set sharing to "Anyone with the link" and try again.',
  unavailable:
    "We couldn't verify this Google link right now. Please try again.",
} as const;

export type VerificationFetch = (
  input: string,
  init: RequestInit
) => Promise<Response>;

export type GoogleLinkVerificationResult =
  | { ok: true; link: GoogleLink }
  | { ok: false; status: 400 | 502; message: string };

export type ResourceUrlVerificationResult =
  | { ok: true }
  | { ok: false; status: 400 | 502; message: string };

function getVerificationUrl(link: GoogleLink): string {
  if (link.kind === "drive") {
    return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(link.id)}&export=download`;
  }
  return link.downloadUrl;
}

function isGoogleUserContentLocation(location: string | null): boolean {
  if (!location) return false;
  try {
    const url = new URL(location, "https://docs.google.com");
    return (
      url.protocol === "https:" &&
      (url.hostname === "googleusercontent.com" ||
        url.hostname.endsWith(".googleusercontent.com"))
    );
  } catch {
    return false;
  }
}

/**
 * Decide whether Google's response to our accessibility probe proves the
 * document is publicly viewable without authentication.
 */
export function isPublicGoogleLinkResponse(
  link: GoogleLink,
  response: Pick<Response, "status" | "headers">
): boolean {
  if (link.kind === "drive") {
    // Google serves the bytes (or a large-file confirmation page) for public
    // Drive files; missing or restricted files return 4xx.
    return response.status === 200 || response.status === 206;
  }

  if (
    response.status === 301 ||
    response.status === 302 ||
    response.status === 303 ||
    response.status === 307 ||
    response.status === 308
  ) {
    // Public Docs/Sheets/Slides exports redirect to a googleusercontent host.
    return isGoogleUserContentLocation(response.headers.get("location"));
  }

  if (response.status === 200 || response.status === 206) {
    const contentType =
      response.headers.get("content-type")?.toLowerCase() ?? "";
    return !contentType.includes("text/html");
  }

  return false;
}

export async function verifyGoogleLink(
  url: string,
  fetchImpl: VerificationFetch = fetch
): Promise<GoogleLinkVerificationResult> {
  const link = parseGoogleLink(url);
  if (!link) {
    return { ok: false, status: 400, message: GOOGLE_LINK_MESSAGES.invalid };
  }

  try {
    const response = await fetchImpl(getVerificationUrl(link), {
      method: "HEAD",
      redirect: "manual",
      cache: "no-store",
      headers: {
        "User-Agent": VERIFIER_USER_AGENT,
        Accept: "*/*",
      },
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });

    if (isPublicGoogleLinkResponse(link, response)) {
      return { ok: true, link };
    }

    if (response.status === 429 || response.status >= 500) {
      return {
        ok: false,
        status: 502,
        message: GOOGLE_LINK_MESSAGES.unavailable,
      };
    }

    return {
      ok: false,
      status: 400,
      message: GOOGLE_LINK_MESSAGES.inaccessible,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      message: GOOGLE_LINK_MESSAGES.unavailable,
    };
  }
}

/**
 * Verify any accepted resource URL. Google links must be publicly accessible;
 * other allowed hosts (ImageKit uploads) are already controlled by the app.
 */
export async function verifyResourceUrl(
  url: string,
  fetchImpl: VerificationFetch = fetch
): Promise<ResourceUrlVerificationResult> {
  const link = parseGoogleLink(url);
  if (!link) {
    try {
      const host = new URL(url).hostname;
      if (host === "drive.google.com" || host === "docs.google.com") {
        return {
          ok: false,
          status: 400,
          message: GOOGLE_LINK_MESSAGES.invalid,
        };
      }
    } catch {
      return {
        ok: false,
        status: 400,
        message: GOOGLE_LINK_MESSAGES.invalid,
      };
    }
    return { ok: true };
  }

  const result = await verifyGoogleLink(url, fetchImpl);
  if (result.ok) return { ok: true };
  return {
    ok: false,
    status: result.status,
    message: result.message,
  };
}
