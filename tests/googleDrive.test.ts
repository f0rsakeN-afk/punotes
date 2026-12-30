import { describe, expect, test } from "bun:test";

import {
  canPreviewInDialog,
  getDownloadUrl,
  getFileId,
  getPreviewUrl,
  isAllowedResourceUrl,
  parseGoogleLink,
} from "@/utils/googleDrive";
import {
  GOOGLE_LINK_MESSAGES,
  isPublicGoogleLinkResponse,
  verifyGoogleLink,
  verifyResourceUrl,
} from "@/lib/googleLinkVerification";

describe("googleDrive link parsing", () => {
  test("parses Drive file and query-param links", () => {
    for (const url of [
      "https://drive.google.com/file/d/abc123/view",
      "https://drive.google.com/file/d/abc123/preview?usp=sharing",
      "https://drive.google.com/open?id=abc123",
      "https://drive.google.com/uc?export=download&id=abc123",
    ]) {
      const link = parseGoogleLink(url);
      expect(link).toEqual({
        kind: "drive",
        id: "abc123",
        previewUrl: "https://drive.google.com/file/d/abc123/preview",
        downloadUrl:
          "https://drive.google.com/uc?export=download&id=abc123",
      });
    }
  });

  test("parses Google Docs, Sheets, and Slides links", () => {
    expect(
      parseGoogleLink(
        "https://docs.google.com/document/d/doc123/edit?usp=sharing"
      )
    ).toEqual({
      kind: "document",
      id: "doc123",
      previewUrl: "https://docs.google.com/document/d/doc123/preview",
      downloadUrl:
        "https://docs.google.com/document/d/doc123/export?format=pdf",
    });

    expect(
      parseGoogleLink(
        "https://docs.google.com/spreadsheets/u/0/d/sheet123/edit"
      )
    ).toEqual({
      kind: "spreadsheet",
      id: "sheet123",
      previewUrl: "https://docs.google.com/spreadsheets/d/sheet123/preview",
      downloadUrl:
        "https://docs.google.com/spreadsheets/d/sheet123/export?format=pdf",
    });

    expect(
      parseGoogleLink(
        "https://docs.google.com/presentation/d/slides123/edit#slide=id.p"
      )
    ).toEqual({
      kind: "presentation",
      id: "slides123",
      previewUrl: "https://docs.google.com/presentation/d/slides123/preview",
      downloadUrl:
        "https://docs.google.com/presentation/d/slides123/export/pdf",
    });
  });

  test("rejects unsupported or malformed Google-looking links", () => {
    for (const url of [
      "http://drive.google.com/file/d/abc123/view",
      "https://drive.google.com.evil.test/file/d/abc123/view",
      "https://docs.google.com.evil.test/document/d/doc123/edit",
      "https://drive.google.com/drive/folders/folder123",
      "https://docs.google.com/forms/d/form123/viewform",
      "https://docs.google.com/document/d/doc.123/edit",
      "https://docs.google.com/document/d/",
      "javascript:alert(1)",
      "not-a-url",
    ]) {
      expect(parseGoogleLink(url)).toBeNull();
    }
  });

  test("derives preview/download URLs and leaves other hosts untouched", () => {
    const docUrl = "https://docs.google.com/document/d/doc123/edit";
    expect(getFileId(docUrl)).toBe("doc123");
    expect(getPreviewUrl(docUrl)).toBe(
      "https://docs.google.com/document/d/doc123/preview"
    );
    expect(getDownloadUrl(docUrl)).toBe(
      "https://docs.google.com/document/d/doc123/export?format=pdf"
    );

    const imagekitUrl = "https://ik.imagekit.io/punotes/file.pdf";
    expect(getFileId(imagekitUrl)).toBeNull();
    expect(getPreviewUrl(imagekitUrl)).toBe(imagekitUrl);
    expect(getDownloadUrl(imagekitUrl)).toBe(imagekitUrl);

    const docxUrl = "https://ik.imagekit.io/punotes/Unit_3.docx?updatedAt=1";
    expect(getPreviewUrl(docxUrl)).toBe(
      `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(docxUrl)}`
    );
    expect(getDownloadUrl(docxUrl)).toBe(docxUrl);
  });

  test("opens direct ImageKit files in a new tab instead of an iframe dialog", () => {
    expect(
      canPreviewInDialog("https://ik.imagekit.io/punotes/file.pdf")
    ).toBe(false);
    expect(
      canPreviewInDialog("https://ik.imagekit.io/punotes/Unit_3.docx")
    ).toBe(true);
    expect(
      canPreviewInDialog("https://drive.google.com/file/d/abc123/view")
    ).toBe(true);
  });

  test("allows Google Drive/Docs and ImageKit hosts only", () => {
    expect(
      isAllowedResourceUrl("https://drive.google.com/file/d/abc123/view")
    ).toBe(true);
    expect(
      isAllowedResourceUrl("https://docs.google.com/document/d/doc123/edit")
    ).toBe(true);
    expect(isAllowedResourceUrl("https://ik.imagekit.io/punotes/file.pdf")).toBe(
      true
    );
    for (const url of [
      "https://evil.test/file",
      "https://ik.imagekit.io.evil.test/file.pdf",
      "http://ik.imagekit.io/punotes/file.pdf",
      "https://drive.google.com/drive/folders/folder123",
    ]) {
      expect(isAllowedResourceUrl(url)).toBe(false);
    }
  });
});

describe("Google link verification", () => {
  test("recognizes public Drive and Docs responses", () => {
    const drive = parseGoogleLink(
      "https://drive.google.com/file/d/abc123/view"
    )!;
    expect(
      isPublicGoogleLinkResponse(drive, new Response(null, { status: 200 }))
    ).toBe(true);
    expect(
      isPublicGoogleLinkResponse(drive, new Response(null, { status: 404 }))
    ).toBe(false);
    expect(
      isPublicGoogleLinkResponse(drive, new Response(null, { status: 302 }))
    ).toBe(false);

    const doc = parseGoogleLink(
      "https://docs.google.com/document/d/doc123/edit"
    )!;
    expect(
      isPublicGoogleLinkResponse(
        doc,
        new Response(null, {
          status: 307,
          headers: {
            location:
              "https://doc-0g-4c-docstext.googleusercontent.com/export/file",
          },
        })
      )
    ).toBe(true);
    expect(
      isPublicGoogleLinkResponse(
        doc,
        new Response(null, {
          status: 302,
          headers: { location: "https://accounts.google.com/ServiceLogin" },
        })
      )
    ).toBe(false);
    expect(
      isPublicGoogleLinkResponse(
        doc,
        new Response("<html>Sign in</html>", {
          status: 200,
          headers: { "content-type": "text/html" },
        })
      )
    ).toBe(false);
    expect(
      isPublicGoogleLinkResponse(
        doc,
        new Response("%PDF", {
          status: 200,
          headers: { "content-type": "application/pdf" },
        })
      )
    ).toBe(true);
  });

  test("verifies links with a HEAD probe and reports clear failures", async () => {
    let requestedUrl = "";
    let requestedMethod = "";

    const ok = await verifyGoogleLink(
      "https://docs.google.com/spreadsheets/d/sheet123/edit",
      async (input, init) => {
        requestedUrl = input;
        requestedMethod = init.method ?? "GET";
        return new Response(null, {
          status: 307,
          headers: {
            location: "https://doc-14-90-sheets.googleusercontent.com/export/f",
          },
        });
      }
    );

    expect(ok.ok).toBe(true);
    expect(requestedMethod).toBe("HEAD");
    expect(requestedUrl).toBe(
      "https://docs.google.com/spreadsheets/d/sheet123/export?format=pdf"
    );

    const inaccessible = await verifyGoogleLink(
      "https://drive.google.com/file/d/abc123/view",
      async () => new Response(null, { status: 403 })
    );
    expect(inaccessible).toEqual({
      ok: false,
      status: 400,
      message: GOOGLE_LINK_MESSAGES.inaccessible,
    });

    const unavailable = await verifyResourceUrl(
      "https://drive.google.com/file/d/abc123/view",
      async () => {
        throw new TypeError("network down");
      }
    );
    expect(unavailable).toEqual({
      ok: false,
      status: 502,
      message: GOOGLE_LINK_MESSAGES.unavailable,
    });
  });

  test("skips verification for ImageKit and rejects invalid Google host paths", async () => {
    const fetchThatFails = async () => {
      throw new Error("should not be called");
    };

    expect(
      await verifyResourceUrl(
        "https://ik.imagekit.io/punotes/file.pdf",
        fetchThatFails
      )
    ).toEqual({ ok: true });

    expect(
      await verifyResourceUrl(
        "https://drive.google.com/drive/folders/folder123",
        fetchThatFails
      )
    ).toEqual({
      ok: false,
      status: 400,
      message: GOOGLE_LINK_MESSAGES.invalid,
    });
  });
});
