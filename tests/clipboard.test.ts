import { afterEach, describe, expect, test } from "bun:test";

import { copyTextToClipboard } from "@/lib/clipboard";

const globals = globalThis as Record<string, unknown>;

afterEach(() => {
  delete globals.window;
  delete globals.document;
  delete globals.HTMLElement;
});

describe("copyTextToClipboard", () => {
  test("returns false when there is no browser window", async () => {
    delete globals.window;
    expect(await copyTextToClipboard("hello")).toBe(false);
  });

  test("uses the async Clipboard API in secure contexts", async () => {
    let copied = "";
    globals.window = { isSecureContext: true };
    globals.navigator = {
      clipboard: {
        writeText: async (text: string) => {
          copied = text;
        },
      },
    };
    expect(await copyTextToClipboard("note link")).toBe(true);
    expect(copied).toBe("note link");
  });

  test("falls back to a temporary textarea when clipboard access is unavailable", async () => {
    let appended = false;
    let removed = false;
    let focused = false;
    let selected = false;
    let range: [number, number] | null = null;
    let command: string | null = null;
    let restoredFocus = false;
    const attributes = new Map<string, string>();
    class FakeHTMLElement {
      focus(options?: { preventScroll?: boolean }) {
        restoredFocus = options?.preventScroll === true;
      }
    }
    const previousFocus = new FakeHTMLElement();
    const textarea = {
      value: "",
      style: {} as Record<string, string>,
      setAttribute(name: string, value: string) {
        attributes.set(name, value);
      },
      focus(options?: { preventScroll?: boolean }) {
        focused = options?.preventScroll === true;
      },
      select() {
        selected = true;
      },
      setSelectionRange(start: number, end: number) {
        range = [start, end];
      },
      remove() {
        removed = true;
      },
    };

    globals.window = { isSecureContext: false };
    globals.navigator = {};
    globals.HTMLElement = FakeHTMLElement;
    globals.document = {
      activeElement: previousFocus,
      body: {
        appendChild(node: unknown) {
          expect(node).toBe(textarea);
          appended = true;
        },
      },
      createElement(tag: string) {
        expect(tag).toBe("textarea");
        return textarea;
      },
      execCommand(cmd: string) {
        command = cmd;
        return true;
      },
    };

    expect(await copyTextToClipboard("fallback text")).toBe(true);
    expect(appended).toBe(true);
    expect(removed).toBe(true);
    expect(restoredFocus).toBe(true);
    expect(textarea.value).toBe("fallback text");
    expect(attributes.get("readonly")).toBe("");
    expect(attributes.get("aria-hidden")).toBe("true");
    expect(focused).toBe(true);
    expect(selected).toBe(true);
    expect(range as [number, number] | null).toEqual([
      0,
      "fallback text".length,
    ]);
    expect(command as string | null).toBe("copy");
  });

  test("reports failure when the legacy copy command fails", async () => {
    globals.window = { isSecureContext: false };
    globals.navigator = {};
    globals.document = {
      activeElement: null,
      body: { appendChild() {} },
      createElement() {
        return {
          value: "",
          style: {},
          setAttribute() {},
          focus() {},
          select() {},
          setSelectionRange() {},
          remove() {},
        };
      },
      execCommand() {
        return false;
      },
    };
    expect(await copyTextToClipboard("nope")).toBe(false);
  });
});
