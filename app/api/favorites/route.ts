import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { z } from "zod";
import { cacheGet, cacheSet, cacheDelete, buildCacheKey } from "@/lib/cache";
import { treeifyError } from "zod";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";

type FavoriteType = "NOTES" | "SYLLABUS" | "PYQ";

interface Favorite {
  id: string;
  type: FavoriteType;
  itemId: string;
  createdAt: string;
}

function normalizeFavorite(value: unknown): Favorite | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.itemId !== "string" ||
    (record.type !== "NOTES" &&
      record.type !== "SYLLABUS" &&
      record.type !== "PYQ")
  ) {
    return null;
  }
  const createdAt =
    record.createdAt instanceof Date
      ? record.createdAt.toISOString()
      : typeof record.createdAt === "string"
        ? record.createdAt
        : null;
  if (!createdAt) return null;
  return {
    id: record.id,
    type: record.type,
    itemId: record.itemId,
    createdAt,
  };
}

/**
 * Normalize cached/DB rows to an explicit public allow-list so legacy cache
 * entries can never leak the internal userId (Stack ID) to the client.
 */
function normalizeFavorites(value: unknown): Favorite[] | null {
  if (!Array.isArray(value)) return null;
  const normalized: Favorite[] = [];
  for (const item of value) {
    const favorite = normalizeFavorite(item);
    if (!favorite) return null;
    normalized.push(favorite);
  }
  return normalized;
}

const favoriteSchema = z.object({
  type: z.enum(["NOTES", "SYLLABUS", "PYQ"]),
  itemId: z.string().min(1, "Item ID is required").max(100),
});

const FAVORITES_CACHE_TTL = 300; // 5 minutes

function favoritesCacheKey(userId: string) {
  return buildCacheKey("favorites", userId);
}

export async function GET() {
  try {
    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (session.blocked) {
      return NextResponse.json({ error: ERROR_MESSAGES.FORBIDDEN }, { status: 403 });
    }
    const userId = session.stackUser.id;

    const cacheKey = favoritesCacheKey(userId);
    const cached = normalizeFavorites(await cacheGet<unknown>(cacheKey));
    if (cached) {
      return NextResponse.json(cached, {
        status: 200,
        headers: {
          "X-Cache": "HIT",
          "Cache-Control": "private, no-store",
        },
      });
    }

    const favorites = await prisma.favorite.findMany({
      where: { userId },
      select: { id: true, type: true, itemId: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    const safeFavorites =
      normalizeFavorites(favorites) ??
      favorites.map((favorite) => ({
        id: favorite.id,
        type: favorite.type,
        itemId: favorite.itemId,
        createdAt: favorite.createdAt.toISOString(),
      }));

    await cacheSet(cacheKey, safeFavorites, { expire: FAVORITES_CACHE_TTL });

    return NextResponse.json(safeFavorites, {
      status: 200,
      headers: {
        "X-Cache": "MISS",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Error fetching favorites:", sanitizeError(error));
    return NextResponse.json({ error: "Failed to fetch favorites" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.standard(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json({ error: ERROR_MESSAGES.AUTH_REQUIRED }, { status: 401 });
    }
    if (session.blocked) {
      return NextResponse.json({ error: ERROR_MESSAGES.FORBIDDEN }, { status: 403 });
    }
    const userId = session.stackUser.id;

    const bodyResult = await readLimitedJson(req);
    if (!bodyResult.ok) return bodyResult.response;

    const result = favoriteSchema.safeParse(bodyResult.data);
    if (!result.success) {
      return NextResponse.json(
        { error: treeifyError(result.error) },
        { status: 400 }
      );
    }

    const { type, itemId } = result.data;

    const existing = await prisma.favorite.findUnique({
      where: {
        userId_type_itemId: {
          userId,
          type,
          itemId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json({ message: "Already favorited", favorited: true });
    }

    // Validate item exists in the corresponding table.
    if (type === "NOTES") {
      const note = await prisma.notes.findUnique({ where: { id: itemId }, select: { id: true } });
      if (!note) {
        return NextResponse.json({ error: "Note not found" }, { status: 404 });
      }
    } else if (type === "SYLLABUS") {
      const syllabus = await prisma.syllabus.findUnique({ where: { id: itemId }, select: { id: true } });
      if (!syllabus) {
        return NextResponse.json({ error: "Syllabus not found" }, { status: 404 });
      }
    } else if (type === "PYQ") {
      const pyq = await prisma.pYQ.findUnique({ where: { id: itemId }, select: { id: true } });
      if (!pyq) {
        return NextResponse.json({ error: "PYQ not found" }, { status: 404 });
      }
    }

    const favorite = await prisma.favorite.create({
      data: {
        userId,
        type,
        itemId,
      },
      select: { id: true, type: true, itemId: true, createdAt: true },
    });

    await cacheDelete(favoritesCacheKey(userId));

    return NextResponse.json({ message: "Added to favorites", favorited: true, data: favorite }, { status: 201 });
  } catch (error) {
    console.error("Error adding favorite:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.standard(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json({ error: ERROR_MESSAGES.AUTH_REQUIRED }, { status: 401 });
    }
    if (session.blocked) {
      return NextResponse.json({ error: ERROR_MESSAGES.FORBIDDEN }, { status: 403 });
    }
    const userId = session.stackUser.id;

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const itemId = searchParams.get("itemId");

    if (!type || !itemId) {
      return NextResponse.json({ error: "Missing type or itemId" }, { status: 400 });
    }

    if (!["NOTES", "SYLLABUS", "PYQ"].includes(type)) {
      return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }

    const deleted = await prisma.favorite.deleteMany({
      where: {
        userId,
        type: type as "NOTES" | "SYLLABUS" | "PYQ",
        itemId,
      },
    });

    await cacheDelete(favoritesCacheKey(userId));

    return NextResponse.json({
      message: deleted.count > 0 ? "Removed from favorites" : "Already removed from favorites",
      favorited: false,
    });
  } catch (error) {
    console.error("Error removing favorite:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}
