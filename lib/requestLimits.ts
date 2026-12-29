import { NextRequest, NextResponse } from "next/server";

export const MAX_BODY_SIZE = 100 * 1024; // 100KB

function tooLarge(maxBytes: number): NextResponse {
  return NextResponse.json(
    { error: `Request body too large. Maximum size is ${Math.round(maxBytes / 1024)}KB` },
    { status: 413 }
  );
}

function invalidBody(): NextResponse {
  return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
}

/**
 * Fast path body size validation via Content-Length header.
 * The streaming reader below is the real enforcement; this rejects obvious
 * oversized requests before any body bytes are read.
 */
export function validateBodySize(
  request: Request,
  maxBytes: number = MAX_BODY_SIZE
): NextResponse | null {
  const contentLength = request.headers.get("content-length");

  if (contentLength) {
    const size = Number.parseInt(contentLength, 10);
    if (!Number.isNaN(size) && size > maxBytes) {
      return tooLarge(maxBytes);
    }
  }

  return null;
}

export type LimitedJsonResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

/**
 * Read and parse a JSON request body while enforcing a hard byte limit on the
 * actual stream. `Content-Length` can be absent (chunked), spoofed, or
 * compressed, so header-only checks are not a limit.
 */
export async function readLimitedJson<T = unknown>(
  request: Request,
  maxBytes: number = MAX_BODY_SIZE
): Promise<LimitedJsonResult<T>> {
  const headerError = validateBodySize(request, maxBytes);
  if (headerError) return { ok: false, response: headerError };

  if (!request.body) return { ok: false, response: invalidBody() };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, response: tooLarge(maxBytes) };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, response: invalidBody() };
  }

  try {
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const text = new TextDecoder().decode(merged);
    if (!text.trim()) return { ok: false, response: invalidBody() };

    return { ok: true, data: JSON.parse(text) as T };
  } catch {
    return { ok: false, response: invalidBody() };
  }
}

/**
 * @deprecated Use `readLimitedJson` so chunked bodies are bounded while
 * streaming. Kept for backwards compatibility with any external callers.
 */
export function validateParsedBodySize(
  body: unknown,
  maxBytes: number = MAX_BODY_SIZE
): NextResponse | null {
  try {
    const size = new TextEncoder().encode(JSON.stringify(body)).byteLength;
    if (size > maxBytes) {
      return tooLarge(maxBytes);
    }
  } catch {
    return invalidBody();
  }
  return null;
}

/**
 * Legacy helper preserved for routes that already validated body size via
 * Content-Length before reading. Prefer `readLimitedJson`.
 */
export function getBodySizeError(request: NextRequest): NextResponse | null {
  return validateBodySize(request);
}
