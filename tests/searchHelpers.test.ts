import { describe, expect, test } from "bun:test";

import {
  compareSearchResults,
  escapeLike,
  mapSearchRows,
  type RawSearchRow,
  type SearchResult,
} from "@/lib/searchHelpers";

const baseRow: RawSearchRow = {
  type: "NOTES",
  id: "note-1",
  name: "Data Structures",
  subject: "Computer Science",
  branch: "Computer Engineering",
  semester: "3",
  url: "https://drive.google.com/file/d/1",
  createdAt: new Date("2026-01-10T00:00:00.000Z"),
  score: 0.75,
  total_count: 1,
};

describe("escapeLike", () => {
  test("escapes backslashes before wildcard characters", () => {
    expect(escapeLike("100%_done\\now")).toBe("100\\%\\_done\\\\now");
    expect(escapeLike("plain text")).toBe("plain text");
  });

  test("escapes every wildcard occurrence", () => {
    expect(escapeLike("%%__")).toBe("\\%\\%\\_\\_");
  });
});

describe("mapSearchRows", () => {
  test("maps notes rows including optional subject and score fallback", () => {
    expect(mapSearchRows([baseRow])).toEqual([
      {
        type: "NOTES",
        id: "note-1",
        title: "Data Structures",
        subject: "Computer Science",
        branch: "Computer Engineering",
        semester: "3",
        url: "https://drive.google.com/file/d/1",
        createdAt: "2026-01-10T00:00:00.000Z",
        score: 0.75,
        contributor: null,
      },
    ]);

    const mapped = mapSearchRows([
      {
        ...baseRow,
        name: undefined,
        subject: null,
        score: Number.NaN,
      },
    ]);
    expect(mapped[0].title).toBe("");
    expect(mapped[0].subject).toBeUndefined();
    expect(mapped[0].score).toBe(0);
  });

  test("maps syllabus and PYQ rows with generated titles", () => {
    const mapped = mapSearchRows([
      { ...baseRow, type: "SYLLABUS", id: "s1", branch: "BCA", semester: "4" },
      {
        ...baseRow,
        type: "PYQ",
        id: "p1",
        branch: "BIT",
        semester: "5",
        year: "2025",
      },
      {
        ...baseRow,
        type: "PYQ",
        id: "p2",
        branch: "BIT",
        semester: "5",
        year: undefined,
      },
    ]);
    expect(mapped[0].title).toBe("Syllabus - BCA - Sem 4");
    expect(mapped[1].title).toBe("PYQ - BIT - 2025");
    expect(mapped[2].title).toBe("PYQ - BIT - ");
  });
});

describe("compareSearchResults", () => {
  const result = (
    id: string,
    score: number,
    createdAt: string
  ): SearchResult => ({
    type: "NOTES",
    id,
    title: id,
    branch: "BCE",
    semester: "1",
    url: "https://drive.google.com/file/d/x",
    createdAt,
    score,
    contributor: null,
  });

  test("orders by score, then newest, then id", () => {
    const items = [
      result("b", 0.5, "2026-01-02T00:00:00.000Z"),
      result("a", 0.5, "2026-01-02T00:00:00.000Z"),
      result("c", 0.5, "2026-01-03T00:00:00.000Z"),
      result("d", 0.9, "2025-01-01T00:00:00.000Z"),
    ];
    expect(items.sort(compareSearchResults).map((item) => item.id)).toEqual([
      "d",
      "c",
      "a",
      "b",
    ]);
  });
});
