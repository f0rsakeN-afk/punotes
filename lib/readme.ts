import prisma from "@/lib/prisma";

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_OWNER = process.env.GITHUB_OWNER || "f0rsakeN-afk";
const GITHUB_REPO = process.env.GITHUB_REPO || "punotes-content";

const GITHUB_TIMEOUT_MS = 8000;
const GITHUB_REVALIDATE_SECONDS = 300;
const README_CONTENT_CACHE_TAG = "readme-content";

export interface ReadmeRecord {
  title: string;
  branch: string | null;
  semester: string | null;
  createdAt: string;
  updatedAt: string;
  content: string;
}

export interface ReadmeResult {
  readme: ReadmeRecord | null;
  error: boolean;
}

/**
 * Older notes were saved as the raw HTML of a GitHub code block:
 * `<pre><code>...</code></pre>` with escaped angle brackets. Unwrap and
 * decode them so the markdown renderer gets clean source.
 */
export function normalizeReadmeContent(raw: string): string {
  let content = raw.trim();
  const wrapped = content.match(
    /^<pre><code>([\s\S]*)<\/code><\/pre>\s*(?:<p>\s*<\/p>)?$/
  );
  if (wrapped) content = wrapped[1];

  return content
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    // Legacy notes sometimes start with a stray horizontal rule from an
    // old frontmatter block. Drop it so the page opens straight on the title.
    .replace(/^---\s*\n+/, "");
}

export async function getReadme(slug: string): Promise<ReadmeResult> {
  const row = await prisma.readme.findUnique({ where: { slug } });
  if (!row) return { readme: null, error: false };

  let content = row.content ?? "";

  if (!content.trim() && row.githubPath) {
    try {
      const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${row.githubPath}`;
      const resp = await fetch(url, {
        headers: {
          ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
          Accept: "application/vnd.github.v3.raw",
        },
        next: {
          revalidate: GITHUB_REVALIDATE_SECONDS,
          tags: [README_CONTENT_CACHE_TAG],
        },
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      });
      if (!resp.ok) throw new Error(`GitHub responded ${resp.status}`);
      content = await resp.text();
    } catch (error) {
      console.error("Error fetching readme:", error);
      return { readme: null, error: true };
    }
  }

  return {
    readme: {
      title: row.title,
      branch: row.branch?.trim() || null,
      semester: row.semester?.trim() || null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      content: normalizeReadmeContent(content),
    },
    error: false,
  };
}
