import "server-only";

import prisma from "@/lib/prisma";
import {
  favoriteDeepLink,
  type Favorite,
  type FavoriteMeta,
} from "@/lib/favorites";

const MAX_RESOURCE_ID_LENGTH = 128;

export interface FavoriteRow {
  id: string;
  type: "NOTES" | "SYLLABUS" | "PYQ";
  itemId: string;
  createdAt: Date | string;
}

function validIds(ids: string[]): string[] {
  return Array.from(
    new Set(
      ids.filter(
        (id) => id.length > 0 && id.length <= MAX_RESOURCE_ID_LENGTH
      )
    )
  );
}

function semesterLabel(semester: string): string {
  return `Semester ${semester}`;
}

async function getFavoriteMetadata(
  rows: FavoriteRow[]
): Promise<Map<string, FavoriteMeta>> {
  const grouped = {
    NOTES: [] as string[],
    SYLLABUS: [] as string[],
    PYQ: [] as string[],
  };
  for (const row of rows) {
    grouped[row.type].push(row.itemId);
  }

  const noteIds = validIds(grouped.NOTES);
  const syllabusIds = validIds(grouped.SYLLABUS);
  const pyqIds = validIds(grouped.PYQ);

  const [notes, syllabus, pyqs] = await Promise.all([
    noteIds.length
      ? prisma.notes.findMany({
          where: { id: { in: noteIds } },
          select: {
            id: true,
            name: true,
            subject: true,
            branch: true,
            semester: true,
            fileSize: true,
          },
        })
      : Promise.resolve([]),
    syllabusIds.length
      ? prisma.syllabus.findMany({
          where: { id: { in: syllabusIds } },
          select: {
            id: true,
            branch: true,
            semester: true,
            fileSize: true,
          },
        })
      : Promise.resolve([]),
    pyqIds.length
      ? prisma.pYQ.findMany({
          where: { id: { in: pyqIds } },
          select: {
            id: true,
            branch: true,
            semester: true,
            year: true,
            fileSize: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const meta = new Map<string, FavoriteMeta>();

  for (const note of notes) {
    meta.set(`NOTES:${note.id}`, {
      title: note.name || note.subject,
      subtitle: `${note.subject} · ${note.branch} · ${semesterLabel(note.semester)}`,
      branch: note.branch,
      semester: note.semester,
      fileSize: note.fileSize,
      year: null,
      subject: note.subject,
      href: favoriteDeepLink("NOTES", note.id, note.branch, note.semester),
    });
  }
  for (const item of syllabus) {
    meta.set(`SYLLABUS:${item.id}`, {
      title: `${item.branch} Syllabus`,
      subtitle: semesterLabel(item.semester),
      branch: item.branch,
      semester: item.semester,
      fileSize: item.fileSize,
      year: null,
      subject: null,
      href: favoriteDeepLink("SYLLABUS", item.id, item.branch, item.semester),
    });
  }
  for (const item of pyqs) {
    meta.set(`PYQ:${item.id}`, {
      title: `${item.year} Past Questions`,
      subtitle: `${item.branch} · ${semesterLabel(item.semester)}`,
      branch: item.branch,
      semester: item.semester,
      fileSize: item.fileSize,
      year: item.year,
      subject: null,
      href: favoriteDeepLink("PYQ", item.id, item.branch, item.semester),
    });
  }

  return meta;
}

/**
 * Enrich favorites with only allow-listed public metadata. Internal IDs,
 * Stack IDs, emails, and storage URLs never leave this function.
 */
export async function enrichFavorites(rows: FavoriteRow[]): Promise<Favorite[]> {
  if (rows.length === 0) return [];
  const metadata = await getFavoriteMetadata(rows);

  return rows.map((row) => {
    const meta = metadata.get(`${row.type}:${row.itemId}`);
    const createdAt =
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : row.createdAt;
    if (!meta) {
      // A deleted resource stays visible so the user can remove it, but the
      // card clearly says it is unavailable instead of linking nowhere.
      return {
        id: row.id,
        type: row.type,
        itemId: row.itemId,
        createdAt,
        meta: {
          title: "Resource unavailable",
          subtitle: "This item was removed from the library.",
          branch: "",
          semester: "",
          fileSize: null,
          year: null,
          subject: null,
          href: "/pdfs",
        },
      };
    }
    return {
      id: row.id,
      type: row.type,
      itemId: row.itemId,
      createdAt,
      meta,
    };
  });
}

export async function enrichFavorite(row: FavoriteRow): Promise<Favorite> {
  const [favorite] = await enrichFavorites([row]);
  return favorite;
}
