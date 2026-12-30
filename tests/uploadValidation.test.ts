import { describe, expect, test } from "bun:test";
import { formatUploadSize, MAX_UPLOAD_SIZE_BYTES } from "@/lib/uploadLimits";
import { validateUploadFile } from "@/components/upload/uploadValidation";
import { syllabusSchema } from "@/schema/upload";

describe("formatUploadSize", () => {
  test("formats bytes, KB and MB compactly", () => {
    expect(formatUploadSize(0)).toBe("0 B");
    expect(formatUploadSize(512)).toBe("512 B");
    expect(formatUploadSize(1536)).toBe("1.5 KB");
    expect(formatUploadSize(1024 * 1024)).toBe("1 MB");
    expect(formatUploadSize(1.36 * 1024 * 1024)).toBe("1.36 MB");
  });
});

describe("validateUploadFile", () => {
  test("accepts PDF and DOCX files", () => {
    expect(
      validateUploadFile(
        new File(["pdf"], "syllabus.pdf", { type: "application/pdf" })
      )
    ).toBeNull();
    expect(
      validateUploadFile(
        new File(["docx"], "notes.docx", {
          type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        })
      )
    ).toBeNull();
  });

  test("accepts valid extensions when the browser omits the MIME type", () => {
    expect(
      validateUploadFile(new File(["pdf"], "SYLLABUS.PDF", { type: "" }))
    ).toBeNull();
  });

  test("rejects wrong types, empty files and oversized files", () => {
    expect(
      validateUploadFile(new File(["img"], "photo.png", { type: "image/png" }))
    ).toBe("Only PDF and DOCX files are supported.");
    expect(
      validateUploadFile(
        new File([], "empty.pdf", { type: "application/pdf" })
      )
    ).toBe("This file is empty. Choose a valid PDF or DOCX file.");
    expect(
      validateUploadFile(
        new File([new Uint8Array(MAX_UPLOAD_SIZE_BYTES + 1)], "big.pdf", {
          type: "application/pdf",
        })
      )
    ).toContain("Maximum size is 25 MB");
  });
});

describe("syllabusSchema", () => {
  test("validates derived file sizes and friendly field errors", () => {
    const invalid = syllabusSchema.safeParse({
      semester: "",
      branch: "",
      fileSize: "",
      url: "https://ik.imagekit.io/demo/file.pdf",
    });
    expect(invalid.success).toBe(false);
    const messages = invalid.success
      ? []
      : invalid.error.issues.map((issue) => issue.message);
    expect(messages).toContain("Select a semester");
    expect(messages).toContain("Select a branch");

    const valid = syllabusSchema.safeParse({
      semester: "7",
      branch: "Computer Engineering",
      fileSize: "1.36 MB",
      url: "https://ik.imagekit.io/demo/file.pdf",
    });
    expect(valid.success).toBe(true);
  });
});
