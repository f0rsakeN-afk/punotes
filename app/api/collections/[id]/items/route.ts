import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { cacheDelete, buildCacheKey } from "@/lib/cache";
import { z } from "zod";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";

const addItemSchema = z.object({
  favoriteId: z.string().cuid("Invalid favoriteId"),
});
const cuidParamSchema = z.string().cuid();
const itemIdQuerySchema = z.string().cuid("Invalid itemId");

async function invalidateCollectionCaches(userId: string, collectionId: string) {
  await Promise.all([
    cacheDelete(buildCacheKey("collection", userId, collectionId)),
    cacheDelete(buildCacheKey("collections", userId)),
  ]);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    if (!cuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid collection ID" }, { status: 400 });
    }

    const bodyResult = await readLimitedJson(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = addItemSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const collection = await prisma.collection.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    const favorite = await prisma.favorite.findFirst({
      where: { id: parsed.data.favoriteId, userId },
      select: { id: true },
    });

    if (!favorite) {
      return NextResponse.json({ error: "Favorite not found" }, { status: 404 });
    }

    const existing = await prisma.collectionItem.findUnique({
      where: {
        collectionId_favoriteId: {
          collectionId: id,
          favoriteId: parsed.data.favoriteId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json({ error: "Item already in collection" }, { status: 400 });
    }

    const item = await prisma.collectionItem.create({
      data: {
        collectionId: id,
        favoriteId: parsed.data.favoriteId,
      },
    });

    await invalidateCollectionCaches(userId, id);

    return NextResponse.json({ id: item.id }, { status: 201 });
  } catch (error) {
    console.error("Error adding to collection:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    if (!cuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid collection ID" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    // Accept `favoriteId` (the actual CollectionItem.favoriteId) or the legacy
    // `itemId` query parameter used by the first client implementation.
    const favoriteId = searchParams.get("favoriteId") ?? searchParams.get("itemId");
    if (!favoriteId) {
      return NextResponse.json({ error: "favoriteId is required" }, { status: 400 });
    }
    if (!itemIdQuerySchema.safeParse(favoriteId).success) {
      return NextResponse.json({ error: "Invalid favoriteId" }, { status: 400 });
    }

    const collection = await prisma.collection.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    const result = await prisma.collectionItem.deleteMany({
      where: { collectionId: id, favoriteId },
    });

    if (result.count === 0) {
      // Try legacy `itemId` semantics: a client may have passed the underlying
      // resource itemId instead of the favorite row id.
      const legacyFavorites = await prisma.favorite.findMany({
        where: { userId, itemId: favoriteId },
        select: { id: true },
      });
      if (legacyFavorites.length > 0) {
        await prisma.collectionItem.deleteMany({
          where: {
            collectionId: id,
            favoriteId: { in: legacyFavorites.map((f) => f.id) },
          },
        });
      }
    }

    await invalidateCollectionCaches(userId, id);

    return NextResponse.json({ message: "Item removed" });
  } catch (error) {
    console.error("Error removing from collection:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}
