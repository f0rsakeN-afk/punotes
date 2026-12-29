"use server";

import { headers } from "next/headers";

import prisma from "@/lib/prisma";
import { ReadmeInput, readmeSchema } from "@/schema/upload";
import { getCurrentUser } from "@/lib/auth";
import { validateCsrfForAction } from "@/lib/csrf";
import { rateLimiters } from "@/lib/rateLimit";
import { invalidateReadmeContent } from "@/lib/contentCache";

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_OWNER = process.env.GITHUB_OWNER || "f0rsaken-afk";
const GITHUB_REPO = process.env.GITHUB_REPO || "punotes-content";
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || "main";

const GITHUB_READ_TIMEOUT_MS = 8000;
const GITHUB_WRITE_TIMEOUT_MS = 10000;

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function isPrismaUniqueError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

export async function uploadReadme(data: ReadmeInput) {
  // 1. CSRF protection for Server Action
  await validateCsrfForAction();

  // 2. Rate limiting - strict limiter first (fail-closed)
  const hdrs = await headers();
  const mockReq = {
    headers: { get: (key: string) => hdrs.get(key) },
  } as unknown as Request;
  const rl = await rateLimiters.strict(mockReq);
  if (!rl.success) {
    throw new Error("Too many requests. Please try again later.");
  }

  // 3. Auth check - ADMIN only (getCurrentUser rejects banned/suspended users)
  const dbUser = await getCurrentUser();
  if (!dbUser || dbUser.role !== "ADMIN") {
    throw new Error("Forbidden: Admin access required");
  }

  // 4. Zod validation; everything below uses the parsed, trimmed data
  const parsed = readmeSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid input");
  }
  const { title, content, branch, semester } = parsed.data;

  const githubToken = GITHUB_TOKEN;
  if (!githubToken) {
    throw new Error("GITHUB_TOKEN is not configured");
  }

  const slug = slugifyTitle(title);
  if (!slug) {
    throw new Error("Title must include at least one letter or number");
  }

  const existing = await prisma.readme.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) {
    throw new Error(
      "A note with this title already exists. Choose a different title."
    );
  }

  const githubPath = `readmes/${branch}/${semester}/${slug}.md`;
  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${githubPath}`;

  try {
    // 1. Check whether the file already exists so we can update it.
    let sha: string | undefined;
    try {
      const existingResponse = await fetch(url, {
        headers: {
          Authorization: `Bearer ${githubToken}`,
          Accept: "application/vnd.github.v3+json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(GITHUB_READ_TIMEOUT_MS),
      });
      if (existingResponse.ok) {
        const existingFile = (await existingResponse
          .json()
          .catch(() => null)) as { sha?: string } | null;
        sha = existingFile?.sha;
      }
    } catch {
      // If the lookup fails, attempt the PUT anyway; GitHub will report a
      // missing sha if the file already exists.
    }

    // 2. Upload to GitHub
    const putResponse = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: "application/vnd.github.v3+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: `Add readme: ${title}`,
        content: Buffer.from(content).toString("base64"),
        branch: GITHUB_BRANCH,
        ...(sha ? { sha } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(GITHUB_WRITE_TIMEOUT_MS),
    });

    if (!putResponse.ok) {
      const errorBody = (await putResponse.json().catch(() => null)) as {
        message?: string;
      } | null;
      throw new Error(
        errorBody?.message || `GitHub responded ${putResponse.status}`
      );
    }
  } catch (error: unknown) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Failed to upload to GitHub";
    console.error("Error uploading readme to GitHub:", message);
    throw new Error(message);
  }

  // 3. Save to database
  try {
    await prisma.readme.create({
      data: {
        title,
        slug,
        githubPath,
        branch,
        semester,
      },
    });
  } catch (error: unknown) {
    if (isPrismaUniqueError(error)) {
      throw new Error(
        "A note with this title already exists. Choose a different title."
      );
    }
    console.error("Error saving readme:", error);
    throw new Error("Failed to save note. Please try again.");
  }

  await invalidateReadmeContent(slug);

  return { success: true };
}
