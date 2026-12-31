import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { cacheGet, cacheSet, buildCacheKey } from "@/lib/cache";
import { rateLimiters } from "@/lib/rateLimit";
import { sanitizeError, ERROR_MESSAGES } from "@/lib/sanitizeError";
import {
  compareSearchResults,
  escapeLike,
  mapSearchRows,
  type RawSearchRow as RawRow,
  type SearchResult,
} from "@/lib/searchHelpers";
import { attachPublicContributorsToResults } from "@/lib/publicLinks";
import { normalizeSearchQuery } from "@/lib/usageEvents";
import { z } from "zod";

export type { SearchResult };

interface SearchResponse {
  results: SearchResult[];
  total: number;
}

type BaseSearchResult = Omit<SearchResult, "contributor">;

interface CachedSearchResponse {
  results: BaseSearchResult[];
  total: number;
}

const RESULTS_LIMIT = 20;
const SEARCH_CACHE_TTL = 600;

async function recordZeroResultSearch(query: string): Promise<void> {
  const normalized = normalizeSearchQuery(query);
  if (!normalized) return;
  try {
    await prisma.usageEvent.create({
      data: { type: "SEARCH_ZERO_RESULT", query: normalized },
    });
  } catch (error) {
    // Demand analytics must never break public search.
    console.error("Failed to record zero-result search:", sanitizeError(error));
  }
}

/**
 * Cached search payloads are runtime JSON and may come from older versions of
 * the app. Validate and normalize the public fields on every read, then attach
 * contributor profiles fresh so profile updates take effect immediately.
 */
function parseCachedSearchResponse(value: unknown): CachedSearchResponse | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.results)) return null;

  const results: BaseSearchResult[] = [];
  for (const item of record.results) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (
      row.type !== "NOTES" &&
      row.type !== "SYLLABUS" &&
      row.type !== "PYQ"
    ) {
      continue;
    }
    if (
      typeof row.id !== "string" ||
      typeof row.title !== "string" ||
      typeof row.branch !== "string" ||
      typeof row.semester !== "string" ||
      typeof row.url !== "string" ||
      typeof row.createdAt !== "string"
    ) {
      continue;
    }
    const score =
      typeof row.score === "number" && Number.isFinite(row.score)
        ? row.score
        : 0;
    results.push({
      type: row.type,
      id: row.id,
      title: row.title,
      branch: row.branch,
      semester: row.semester,
      url: row.url,
      createdAt: row.createdAt,
      ...(typeof row.subject === "string" ? { subject: row.subject } : {}),
      score,
    });
  }

  const total =
    typeof record.total === "number" && Number.isFinite(record.total)
      ? record.total
      : results.length;
  return { results, total };
}

export async function GET(req: NextRequest) {
  try {
    const rateLimit = await rateLimiters.lenient(req);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: { "X-RateLimit-Remaining": String(rateLimit.remaining), "X-RateLimit-Reset": String(rateLimit.reset) } }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawQ = searchParams.get("q") || "";
    const querySchema = z
      .string()
      .min(2)
      .max(100)
      .regex(/^[^<>]*$/, "Invalid query");
    const queryResult = querySchema.safeParse(rawQ.trim());
    if (!queryResult.success) {
      return NextResponse.json({ results: [], total: 0, message: "Query too short or invalid" });
    }
    const query = queryResult.data.toLowerCase().trim();
    if (query.length < 2) {
      return NextResponse.json({ results: [], total: 0, message: "Query too short" });
    }

    const queryCacheKey = buildCacheKey("search:query", query);
    const queryCached = parseCachedSearchResponse(
      await cacheGet<unknown>(queryCacheKey)
    );
    if (queryCached) {
      if (queryCached.total === 0) {
        await recordZeroResultSearch(query);
      }
      const results = await attachPublicContributorsToResults(
        queryCached.results
      );
      return NextResponse.json(
        { results, total: queryCached.total, cached: true },
        { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
      );
    }

    const escaped = escapeLike(query);
    const containsPattern = `%${escaped}%`;
    const prefixPattern = `${escaped}%`;

    const [notesRows, syllabusRows, pyqRows] = await Promise.all([
      prisma.$queryRaw<RawRow[]>`
        WITH ranked AS (
          SELECT
            'NOTES'::text AS type,
            id,
            name,
            subject,
            branch,
            semester,
            url,
            "createdAt",
            (
              GREATEST(
                similarity(LOWER(name), ${query}),
                similarity(LOWER(subject), ${query}),
                similarity(LOWER(branch), ${query}),
                similarity(LOWER(semester), ${query})
              )
              + CASE
                  WHEN LOWER(name) = ${query} OR LOWER(subject) = ${query} THEN 1.0
                  WHEN LOWER(name) LIKE ${prefixPattern} OR LOWER(subject) LIKE ${prefixPattern} THEN 0.5
                  ELSE 0
                END
              + CASE
                  WHEN name ILIKE ${containsPattern}
                    OR subject ILIKE ${containsPattern}
                    OR branch ILIKE ${containsPattern}
                    OR semester ILIKE ${containsPattern}
                  THEN 0.2
                  ELSE 0
                END
            ) AS score,
            COUNT(*) OVER()::int AS total_count
          FROM "Notes"
          WHERE
            name ILIKE ${containsPattern}
            OR subject ILIKE ${containsPattern}
            OR branch ILIKE ${containsPattern}
            OR semester ILIKE ${containsPattern}
            OR similarity(LOWER(name), ${query}) > 0.2
            OR similarity(LOWER(subject), ${query}) > 0.2
            OR similarity(LOWER(branch), ${query}) > 0.2
        )
        SELECT * FROM ranked
        ORDER BY score DESC, "createdAt" DESC, id ASC
        LIMIT ${RESULTS_LIMIT}
      `,
      prisma.$queryRaw<RawRow[]>`
        WITH ranked AS (
          SELECT
            'SYLLABUS'::text AS type,
            id,
            branch,
            semester,
            url,
            "createdAt",
            (
              GREATEST(
                similarity(LOWER(branch), ${query}),
                similarity(LOWER(semester), ${query}),
                similarity(LOWER(branch || ' semester ' || semester), ${query})
              )
              + CASE
                  WHEN LOWER(branch) = ${query} THEN 1.0
                  WHEN LOWER(branch) LIKE ${prefixPattern} THEN 0.5
                  ELSE 0
                END
              + CASE
                  WHEN branch ILIKE ${containsPattern}
                    OR semester ILIKE ${containsPattern}
                    OR (branch || ' ' || semester) ILIKE ${containsPattern}
                  THEN 0.2
                  ELSE 0
                END
            ) AS score,
            COUNT(*) OVER()::int AS total_count
          FROM "Syllabus"
          WHERE
            branch ILIKE ${containsPattern}
            OR semester ILIKE ${containsPattern}
            OR (branch || ' ' || semester) ILIKE ${containsPattern}
            OR similarity(LOWER(branch), ${query}) > 0.2
        )
        SELECT * FROM ranked
        ORDER BY score DESC, "createdAt" DESC, id ASC
        LIMIT ${RESULTS_LIMIT}
      `,
      prisma.$queryRaw<RawRow[]>`
        WITH ranked AS (
          SELECT
            'PYQ'::text AS type,
            id,
            branch,
            semester,
            year,
            url,
            "createdAt",
            (
              GREATEST(
                similarity(LOWER(branch), ${query}),
                similarity(LOWER(year), ${query}),
                similarity(LOWER(semester), ${query}),
                similarity(LOWER(branch || ' ' || year), ${query})
              )
              + CASE
                  WHEN LOWER(branch) = ${query} OR LOWER(year) = ${query} THEN 1.0
                  WHEN LOWER(branch) LIKE ${prefixPattern} THEN 0.5
                  ELSE 0
                END
              + CASE
                  WHEN branch ILIKE ${containsPattern}
                    OR year ILIKE ${containsPattern}
                    OR semester ILIKE ${containsPattern}
                  THEN 0.2
                  ELSE 0
                END
            ) AS score,
            COUNT(*) OVER()::int AS total_count
          FROM "PYQ"
          WHERE
            branch ILIKE ${containsPattern}
            OR year ILIKE ${containsPattern}
            OR semester ILIKE ${containsPattern}
            OR similarity(LOWER(branch), ${query}) > 0.2
            OR similarity(LOWER(year), ${query}) > 0.2
        )
        SELECT * FROM ranked
        ORDER BY score DESC, "createdAt" DESC, id ASC
        LIMIT ${RESULTS_LIMIT}
      `,
    ]);

    const total =
      (notesRows[0]?.total_count ?? 0) +
      (syllabusRows[0]?.total_count ?? 0) +
      (pyqRows[0]?.total_count ?? 0);

    const baseResults = [
      ...mapSearchRows(notesRows),
      ...mapSearchRows(syllabusRows),
      ...mapSearchRows(pyqRows),
    ]
      .sort(compareSearchResults)
      .slice(0, RESULTS_LIMIT);

    // Cache base rows only; contributor profiles are resolved after every
    // read so content caches never hold Stack IDs or stale profile data.
    const cachedPayload: SearchResponse = { results: baseResults, total };
    await cacheSet(queryCacheKey, cachedPayload, { expire: SEARCH_CACHE_TTL });

    const results = await attachPublicContributorsToResults(baseResults);
    if (total === 0) {
      await recordZeroResultSearch(query);
    }

    return NextResponse.json(
      { results, total, cached: false },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("Search error:", sanitizeError(error));
    return NextResponse.json({ error: ERROR_MESSAGES.SERVER_ERROR }, { status: 500 });
  }
}
