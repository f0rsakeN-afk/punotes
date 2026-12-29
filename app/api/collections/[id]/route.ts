import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { cacheGet, cacheSet, cacheDelete, buildCacheKey } from "@/lib/cache";
import { z } from "zod";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";

const updateSchema = z.object({
  name: z.string().min(1).max(50).refine((v) => !/[<>]/.test(v), "Invalid name").optional(),
  description: z.string().max(200).refine((v) => !/[<>]/.test(v), "Invalid description").optional(),
});

const idSchema = z.string().cuid("Invalid collection ID");

const COLLECTION_CACHE_TTL = 300; // 5 minutes

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (session.blocked) {
      return NextResponse.json({ error: ERROR_MESSAGES.FORBIDDEN }, { status: 403 });
    }
    const userId = session.stackUser.id;

    const { id } = await params;
    if (!idSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid collection ID" }, { status: 400 });
    }

    // Ownership is part of the cache key so one user can never read another
    // user's cached collection by guessing its ID.
    const cacheKey = buildCacheKey("collection", userId, id);
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) {
      return NextResponse.json(
        { data: cached, cached: true },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const collection = await prisma.collection.findFirst({
      where: { id, userId },
      include: {
        items: {
          include: {
            favorite: {
              select: { type: true, itemId: true },
            },
          },
          orderBy: { addedAt: "desc" },
        },
      },
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    const data = {
      id: collection.id,
      name: collection.name,
      description: collection.description,
      items: collection.items.map((item) => ({
        id: item.id,
        favoriteId: item.favoriteId,
        type: item.favorite.type,
        itemId: item.favorite.itemId,
        addedAt: item.addedAt,
      })),
      createdAt: collection.createdAt,
    };

    await cacheSet(cacheKey, data, { expire: COLLECTION_CACHE_TTL });

    return NextResponse.json(
      { data, cached: false },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Error fetching collection:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.strict(req);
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
    if (!idSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid collection ID" }, { status: 400 });
    }

    const bodyResult = await readLimitedJson(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = updateSchema.safeParse(bodyResult.data);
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

    if (parsed.data.name) {
      const duplicate = await prisma.collection.findFirst({
        where: { userId, name: parsed.data.name, NOT: { id } },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json({ error: "Collection with this name already exists" }, { status: 400 });
      }
    }

    const updated = await prisma.collection.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
      },
    });

    await Promise.all([
      cacheDelete(buildCacheKey("collection", userId, id)),
      cacheDelete(buildCacheKey("collections", userId)),
    ]);

    return NextResponse.json({ id: updated.id, name: updated.name });
  } catch (error) {
    console.error("Error updating collection:", sanitizeError(error));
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

    const rateLimit = await rateLimiters.strict(req);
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
    if (!idSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid collection ID" }, { status: 400 });
    }

    const collection = await prisma.collection.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    await prisma.collection.delete({ where: { id } });

    await Promise.all([
      cacheDelete(buildCacheKey("collection", userId, id)),
      cacheDelete(buildCacheKey("collections", userId)),
    ]);

    return NextResponse.json({ message: "Collection deleted" });
  } catch (error) {
    console.error("Error deleting collection:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}
