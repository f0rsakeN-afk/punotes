export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  json?: unknown;
  body?: BodyInit | null;
};

function extractErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of ["error", "message"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value;
    }
  }
  if (typeof data === "string" && data.trim() && data.length < 300) {
    return data;
  }
  return fallback;
}

/**
 * Thin fetch wrapper for first-party JSON API routes.
 * Keeps credentials same-origin, parses JSON defensively, and throws an
 * ApiError with a user-safe message for non-2xx responses.
 */
export async function apiFetch<T>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { json, headers, body, credentials, ...rest } = options;
  const finalHeaders = new Headers(headers);

  if (json !== undefined && !finalHeaders.has("Content-Type")) {
    finalHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      credentials: credentials ?? "same-origin",
      headers: finalHeaders,
      body: json !== undefined ? JSON.stringify(json) : body,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      "Network error. Check your connection and try again.",
      0
    );
  }

  const raw = await response.text();
  let data: unknown = undefined;

  if (raw) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("json")) {
      try {
        data = JSON.parse(raw);
      } catch {
        data = null;
      }
    } else {
      try {
        data = JSON.parse(raw);
      } catch {
        data = raw;
      }
    }
  }

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(data, `Request failed (${response.status})`),
      response.status,
      data
    );
  }

  return data as T;
}
