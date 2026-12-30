import prisma from "@/lib/prisma";
import { feedbackSchema } from "@/schema/feedbackSchema";
import { getSessionIdentity } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { treeifyError } from "zod";
import { rateLimiters } from "@/lib/rateLimit";
import { cacheGet, cacheSet, cacheDelete } from "@/lib/cache";
import { validateCsrf } from "@/lib/csrf";
import { readLimitedJson } from "@/lib/requestLimits";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import { CONTENT_CACHE_KEYS } from "@/lib/contentCache";
import {
  sanitizeDisplayName,
  sanitizeProfileImageUrl,
} from "@/lib/userProfile";

// Versioned key so older cached rows containing emails are never served.
const FEEDBACK_CACHE_KEY = CONTENT_CACHE_KEYS.feedbackAll;
const FEEDBACK_CACHE_TTL = 3600; // 1 hour

interface FeedbackView {
  id: string;
  name: string;
  message: string;
  createdAt: string | Date;
  profileImageUrl: string | null;
}

function normalizeFeedbackRecord(value: unknown): FeedbackView | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.message !== "string" ||
    (typeof record.createdAt !== "string" &&
      !(record.createdAt instanceof Date))
  ) {
    return null;
  }
  return {
    id: record.id,
    name: sanitizeDisplayName(record.name) ?? "Anonymous",
    message: record.message,
    createdAt: record.createdAt,
    profileImageUrl: sanitizeProfileImageUrl(record.profileImageUrl),
  };
}

function parseCachedFeedback(value: unknown): FeedbackView[] | null {
  if (!Array.isArray(value)) return null;
  const normalized: FeedbackView[] = [];
  for (const item of value) {
    const record = normalizeFeedbackRecord(item);
    if (!record) return null;
    normalized.push(record);
  }
  return normalized;
}

export async function POST(req: NextRequest) {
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
      return NextResponse.json(
        { message: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401 },
      );
    }
    if (session.blocked) {
      return NextResponse.json(
        { message: ERROR_MESSAGES.FORBIDDEN },
        { status: 403 },
      );
    }

    const bodyResult = await readLimitedJson(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = feedbackSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: treeifyError(parsed.error) },
        { status: 400 },
      );
    }

    const saved = await prisma.feedback.create({
      data: { ...parsed.data },
      select: { id: true, name: true, message: true, createdAt: true },
    });

    await cacheDelete(FEEDBACK_CACHE_KEY);

    return NextResponse.json(
      {
        message: "Feedback submitted",
        data: {
          id: saved.id,
          name: sanitizeDisplayName(saved.name) ?? "Anonymous",
          message: saved.message,
          createdAt: saved.createdAt,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Feedback error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const rateLimit = await rateLimiters.standard(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const session = await getSessionIdentity();
    if (!session) {
      return NextResponse.json(
        { message: ERROR_MESSAGES.AUTH_REQUIRED },
        { status: 401 },
      );
    }

    if (session.blocked || session.dbUser?.role !== "ADMIN") {
      return NextResponse.json(
        { message: ERROR_MESSAGES.FORBIDDEN },
        { status: 403 },
      );
    }

    const cached = parseCachedFeedback(
      await cacheGet<unknown>(FEEDBACK_CACHE_KEY)
    );
    if (cached) {
      return NextResponse.json(
        { data: cached },
        { status: 200, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const rows = await prisma.feedback.findMany({
      select: { id: true, name: true, message: true, createdAt: true, email: true },
      orderBy: { createdAt: "desc" },
    });
    // Resolve avatars server-side by email, then drop emails from the response.
    const emails = Array.from(
      new Set(
        rows
          .map((row) => row.email.trim().toLowerCase())
          .filter((email) => email.length > 0)
      )
    );
    const users =
      emails.length > 0
        ? await prisma.user.findMany({
            where: { email: { in: emails, mode: "insensitive" } },
            select: { email: true, profileImageUrl: true },
          })
        : [];
    const avatarByEmail = new Map(
      users.map((user) => [
        user.email.trim().toLowerCase(),
        sanitizeProfileImageUrl(user.profileImageUrl),
      ])
    );
    const feedbackData: FeedbackView[] = rows.map((row) => ({
      id: row.id,
      name: sanitizeDisplayName(row.name) ?? "Anonymous",
      message: row.message,
      createdAt: row.createdAt,
      profileImageUrl:
        avatarByEmail.get(row.email.trim().toLowerCase()) ?? null,
    }));

    await cacheSet(FEEDBACK_CACHE_KEY, feedbackData, { expire: FEEDBACK_CACHE_TTL });

    return NextResponse.json(
      { data: feedbackData },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Feedback fetch error:", sanitizeError(error));
    return NextResponse.json(
      { error: ERROR_MESSAGES.SERVER_ERROR },
      { status: 500 },
    );
  }
}
