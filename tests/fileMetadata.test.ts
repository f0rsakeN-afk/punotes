import { describe, expect, test } from "bun:test";
import { extractMetadataFromFilename } from "@/components/upload/fileMetadata";

describe("extractMetadataFromFilename", () => {
  test("extracts branch and semester from a syllabus file name", () => {
    expect(
      extractMetadataFromFilename(
        "BE_Computer_7th_Semester_s_Elective_III_Syllabus_OcE_9sJSM.pdf"
      )
    ).toMatchObject({
      semester: "7",
      branch: "Computer Engineering",
    });
  });

  test("extracts semester, branch and readable notes metadata", () => {
    expect(
      extractMetadataFromFilename("Data_Structures_Notes_Sem_3_BCA.pdf")
    ).toEqual({
      semester: "3",
      branch: "BCA",
      title: "Data Structures Notes",
      subject: "Data Structures",
    });
  });

  test("extracts exam year with roman numeral semester and branch code", () => {
    expect(
      extractMetadataFromFilename(
        "BCT_2025_IV_Sem_Data_Structures_PYQ.pdf"
      )
    ).toEqual({
      semester: "4",
      branch: "Computer Engineering",
      year: "2025",
      title: "Data Structures PYQ",
      subject: "Data Structures",
    });
  });

  test("handles short codes and subject-only notes names", () => {
    expect(extractMetadataFromFilename("BEE_assignment_I.pdf")).toEqual({
      title: "BEE assignment I",
      subject: "BEE",
    });
    expect(extractMetadataFromFilename("CPP_lab_II.pdf")).toEqual({
      title: "CPP lab II",
      subject: "CPP",
    });
  });

  test("supports semester forms like S07, 5th sem and semester VII", () => {
    expect(
      extractMetadataFromFilename("S07_BCA_Web_Technology_Notes.pdf")
    ).toMatchObject({ semester: "7", branch: "BCA" });
    expect(
      extractMetadataFromFilename("ECE-5th-Sem-DSP-Notes.pdf")
    ).toMatchObject({
      semester: "5",
      branch: "Electronics and Communication",
    });
    expect(
      extractMetadataFromFilename("Semester-VII_Computer_Networks.pdf")
    ).toMatchObject({
      semester: "7",
      branch: "Computer Engineering",
    });
  });

  test("humanizes underlined lower-case names and skips generic names", () => {
    expect(extractMetadataFromFilename("data structures notes.pdf")).toEqual({
      title: "Data Structures Notes",
      subject: "Data Structures",
    });
    expect(extractMetadataFromFilename("document.pdf")).toEqual({});
    expect(extractMetadataFromFilename("scan_001.pdf")).toEqual({});
    expect(extractMetadataFromFilename("notes.pdf")).toEqual({});
  });
});
