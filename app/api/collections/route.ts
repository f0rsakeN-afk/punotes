import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionIdentity } from "@/lib/auth";
import { cacheGet, cacheSet, cacheDelete, buildCacheKey } from "@/lib/cache";
import { z } from "zod";
import { rateLimiters } from "@/lib/rateLimit";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";

const collectionSchema = z.object({
  name: z.string().min(1, "Name is required").max(50).refine((v) => !/[<>]/.test(v), "Name must not contain < or >"),
  description: z.string().max(200).optional().refine((v) => !v || !/[<>]/.test(v), "Description must not contain < or >"),
});

const COLLECTION_CACHE_TTL = 300; // 5 minutes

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

    const cacheKey = buildCacheKey("collections", userId);
    const cached = await cacheGet<unknown[]>(cacheKey);
    if (cached) {
      return NextResponse.json(
        { data: cached, cached: true },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const collections = await prisma.collection.findMany({
      where: { userId },
      include: {
        _count: {
          select: { items: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const data = collections.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      itemCount: c._count.items,
      createdAt: c.createdAt,
    }));

    await cacheSet(cacheKey, data, { expire: COLLECTION_CACHE_TTL });

    return NextResponse.json(
      { data, cached: false },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Error fetching collections:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const csrfError = validateCsrf(req);
    if (csrfError) return csrfError;

    const rateLimit = await rateLimiters.strict(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED, remaining: rateLimit.remaining },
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

    const parsed = collectionSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const existing = await prisma.collection.findUnique({
      where: { userId_name: { userId, name: parsed.data.name } },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json({ error: "Collection with this name already exists" }, { status: 400 });
    }

    const collection = await prisma.collection.create({
      data: {
        userId,
        name: parsed.data.name,
        description: parsed.data.description,
      },
    });

    await cacheDelete(buildCacheKey("collections", userId));

    return NextResponse.json({ id: collection.id, name: collection.name, itemCount: 0 }, { status: 201 });
  } catch (error) {
    console.error("Error creating collection:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}
