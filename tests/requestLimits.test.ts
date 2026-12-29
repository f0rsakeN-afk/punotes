import { describe, expect, test } from "bun:test";

import {
  readLimitedJson,
  validateBodySize,
} from "@/lib/requestLimits";

describe("validateBodySize", () => {
  test("rejects oversized Content-Length headers", async () => {
    const request = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-length": "2049" },
    });
    const response = validateBodySize(request, 2048);
    expect(response?.status).toBe(413);
    expect(await response?.json()).toEqual({
      error: "Request body too large. Maximum size is 2KB",
    });
  });

  test("allows missing, malformed, or within-limit Content-Length", () => {
    expect(validateBodySize(new Request("http://localhost/api"), 100)).toBeNull();
    expect(
      validateBodySize(
        new Request("http://localhost/api", {
          headers: { "content-length": "100" },
        }),
        100
      )
    ).toBeNull();
    expect(
      validateBodySize(
        new Request("http://localhost/api", {
          headers: { "content-length": "not-a-number" },
        }),
        100
      )
    ).toBeNull();
  });
});

describe("readLimitedJson", () => {
  test("parses valid JSON within the byte limit", async () => {
    const body = JSON.stringify({ name: "DSA", tags: ["trees", "graphs"] });
    const request = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });

    const result = await readLimitedJson<{ name: string; tags: string[] }>(
      request,
      body.length
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({ name: "DSA", tags: ["trees", "graphs"] });
    }
  });

  test("counts bytes rather than characters", async () => {
    const request = new Request("http://localhost/api", {
      method: "POST",
      body: "éé",
    });
    const result = await readLimitedJson(request, 3);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(413);
  });

  test("rejects oversized chunked streams without Content-Length", async () => {
    const encoder = new TextEncoder();
    let pulls = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(encoder.encode("x".repeat(40)));
        if (pulls >= 2) controller.close();
      },
    });
    const request = new Request("http://localhost/api", {
      method: "POST",
      body: stream,
      // @ts-expect-error duplex is required by undici for streaming bodies
      duplex: "half",
    });
    expect(request.headers.get("content-length")).toBeNull();

    const result = await readLimitedJson(request, 50);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(413);
  });

  test("rejects empty, missing, and malformed bodies", async () => {
    const missingBody = new Request("http://localhost/api", { method: "GET" });
    const missing = await readLimitedJson(missingBody);
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.response.status).toBe(400);

    const empty = await readLimitedJson(
      new Request("http://localhost/api", { method: "POST", body: "   " })
    );
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.response.status).toBe(400);

    const malformed = await readLimitedJson(
      new Request("http://localhost/api", { method: "POST", body: "{nope" })
    );
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) expect(malformed.response.status).toBe(400);
  });
});
