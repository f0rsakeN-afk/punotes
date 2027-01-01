import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import robots from "@/app/robots";
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGES,
  DEFAULT_TWITTER_IMAGES,
  INDEXABLE_ROBOTS,
  NOINDEX_ROBOTS,
  PRIVATE_ROBOTS,
  absoluteUrl,
  articleJsonLd,
  breadcrumbListJsonLd,
  collectionPageJsonLd,
  organizationNode,
  personNode,
  siteGraphJsonLd,
  websiteNode,
} from "@/lib/seo";
import { buildSitemap } from "@/lib/sitemap";
import {
  MAIN_SITE_URL,
  ORGANIZATION_ID,
  PERSON_ID,
  SITE_URL,
  WEBSITE_ID,
} from "@/lib/site";
import type { SubjectDirectory } from "@/lib/subjects";

describe("social preview image", () => {
  test("uses the static WebP image everywhere", () => {
    expect(DEFAULT_OG_IMAGE).toEqual({
      url: "/og.webp",
      width: 1672,
      height: 941,
      type: "image/webp",
      alt: "PuNotes – Purbanchal University notes, syllabus and past questions",
    });
    expect(DEFAULT_OG_IMAGES).toEqual([DEFAULT_OG_IMAGE]);
    expect(DEFAULT_TWITTER_IMAGES).toEqual(["/og.webp"]);
  });

  test("serves a real optimized WebP asset and removes the old PNG", () => {
    const webpPath = join(process.cwd(), "public", "og.webp");
    const pngPath = join(process.cwd(), "public", "og.png");

    expect(existsSync(webpPath)).toBe(true);
    expect(existsSync(pngPath)).toBe(false);

    const bytes = readFileSync(webpPath);
    expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
    expect(bytes.length).toBeGreaterThan(10_000);
    expect(bytes.length).toBeLessThan(500_000);
  });
});

describe("robots metadata", () => {
  test("keeps Googlebot preview directives on indexable pages", () => {
    expect(INDEXABLE_ROBOTS).toMatchObject({
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    });
  });

  test("provides safe noindex and private variants", () => {
    expect(NOINDEX_ROBOTS).toMatchObject({
      index: false,
      follow: true,
      googleBot: {
        index: false,
        follow: true,
        "max-image-preview": "large",
      },
    });
    expect(PRIVATE_ROBOTS).toMatchObject({
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
      },
    });
  });
});

describe("structured data helpers", () => {
  test("builds absolute URL helpers from the canonical origin", () => {
    expect(absoluteUrl("/")).toBe(SITE_URL);
    expect(absoluteUrl("/pdfs")).toBe(`${SITE_URL}/pdfs`);
    expect(absoluteUrl("about")).toBe(`${SITE_URL}/about`);
  });

  test("links Person, Organization, and WebSite in one graph", () => {
    const graph = siteGraphJsonLd() as {
      "@context": string;
      "@graph": Array<Record<string, unknown>>;
    };

    expect(graph["@context"]).toBe("https://schema.org");
    expect(graph["@graph"]).toHaveLength(3);

    const person = graph["@graph"].find((node) => node["@type"] === "Person");
    const organization = graph["@graph"].find(
      (node) => node["@type"] === "Organization"
    );
    const website = graph["@graph"].find(
      (node) => node["@type"] === "WebSite"
    );

    expect(person?.["@id"]).toBe(PERSON_ID);
    expect(person?.url).toBe(MAIN_SITE_URL);
    expect(organization?.["@id"]).toBe(ORGANIZATION_ID);
    expect(organization?.founder).toEqual({ "@id": PERSON_ID });
    expect(website?.["@id"]).toBe(WEBSITE_ID);
    expect(website?.author).toEqual({ "@id": PERSON_ID });
    expect(website?.publisher).toEqual({ "@id": ORGANIZATION_ID });

    expect(personNode().sameAs).toContain("https://github.com/f0rsakeN-afk");
    expect(organizationNode().logo).toMatchObject({
      url: `${SITE_URL}/logo.webp`,
    });
    expect(websiteNode().url).toBe(SITE_URL);
  });

  test("builds breadcrumb and collection pages with normalized URLs", () => {
    const breadcrumbs = breadcrumbListJsonLd([
      { name: "Home", path: "/" },
      { name: "Subjects", path: "/subjects" },
      { name: "Data Structures", path: "/subjects/BCA/1/data-structures" },
    ]) as {
      "@type": string;
      itemListElement: Array<{
        "@type": string;
        position: number;
        name: string;
        item: string;
      }>;
    };

    expect(breadcrumbs["@type"]).toBe("BreadcrumbList");
    expect(breadcrumbs.itemListElement).toHaveLength(3);
    expect(breadcrumbs.itemListElement[0]).toEqual({
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: SITE_URL,
    });
    expect(breadcrumbs.itemListElement[2].item).toBe(
      `${SITE_URL}/subjects/BCA/1/data-structures`
    );

    const collection = collectionPageJsonLd({
      name: "BCA Semester 1 Subjects",
      description: "Subjects for BCA Semester 1",
      path: "/subjects/BCA/1",
      items: [
        { name: "Data Structures", url: `${SITE_URL}/subjects/BCA/1/data-structures` },
        { name: "Mathematics" },
      ],
    }) as {
      "@id": string;
      url: string;
      author: { "@id": string };
      isPartOf: { "@id": string };
      mainEntity: {
        "@type": string;
        numberOfItems: number;
        itemListElement: Array<Record<string, unknown>>;
      };
    };

    expect(collection["@id"]).toBe(`${SITE_URL}/subjects/BCA/1#collection`);
    expect(collection.author).toEqual({ "@id": PERSON_ID });
    expect(collection.isPartOf["@id"]).toBe(WEBSITE_ID);
    expect(collection.mainEntity["@type"]).toBe("ItemList");
    expect(collection.mainEntity.numberOfItems).toBe(2);
    expect(collection.mainEntity.itemListElement[1]).toEqual({
      "@type": "ListItem",
      position: 2,
      name: "Mathematics",
    });
  });

  test("uses the WebP OG image in article structured data", () => {
    const article = articleJsonLd({
      headline: "Operating System Notes",
      description: "Notes for Operating System",
      path: "/notes/operating-system",
      datePublished: "2026-01-02T00:00:00.000Z",
    }) as {
      "@id": string;
      url: string;
      image: string;
      datePublished: string;
      dateModified: string;
      author: { "@id": string };
      publisher: { "@id": string };
    };

    expect(article["@id"]).toBe(
      `${SITE_URL}/notes/operating-system#article`
    );
    expect(article.url).toBe(`${SITE_URL}/notes/operating-system`);
    expect(article.image).toBe(`${SITE_URL}/og.webp`);
    expect(article.datePublished).toBe("2026-01-02T00:00:00.000Z");
    expect(article.dateModified).toBe("2026-01-02T00:00:00.000Z");
    expect(article.author).toEqual({ "@id": PERSON_ID });
    expect(article.publisher).toEqual({ "@id": ORGANIZATION_ID });

    const updated = articleJsonLd({
      headline: "Operating System Notes",
      description: "Notes for Operating System",
      path: "/notes/operating-system",
      datePublished: "2026-01-02T00:00:00.000Z",
      dateModified: "2026-02-03T00:00:00.000Z",
    });
    expect(updated.dateModified).toBe("2026-02-03T00:00:00.000Z");
  });
});

describe("robots route", () => {
  test("blocks private routes and ad-free crawl traps", () => {
    const result = robots() as {
      rules: Array<{
        userAgent?: string | string[];
        allow?: string | string[];
        disallow?: string | string[];
      }>;
      sitemap?: string;
      host?: string;
    };

    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(result.host).toBe(SITE_URL);
    expect(result.rules.length).toBeGreaterThanOrEqual(2);

    for (const rule of result.rules) {
      expect(rule.allow).toBe("/");
      expect(rule.disallow).toContain("/api/");
      expect(rule.disallow).toContain("/handler/");
      expect(rule.disallow).toContain("/admin/");
      expect(rule.disallow).toContain("/contribute");
      expect(rule.disallow).toContain("/favorites");
      expect(rule.disallow).toContain("/users");
      expect(rule.disallow).toContain("/submissions");
    }
  });
});

describe("sitemap builder", () => {
  const directory: SubjectDirectory = {
    branches: [
      {
        branch: "Computer Engineering",
        totalNotes: 2,
        totalSubjects: 1,
        semesters: [
          {
            semester: "1",
            totalNotes: 2,
            subjects: [
              { slug: "data-structures", label: "Data Structures", count: 2 },
            ],
          },
        ],
      },
    ],
    totalNotes: 2,
    totalSubjects: 1,
  };

  test("lists public content pages, subject hubs, and dated notes", () => {
    const sitemap = buildSitemap({
      directory,
      readmes: [
        {
          slug: "operating-system",
          updatedAt: "2026-12-31T14:50:57.083Z",
        },
        { slug: "", updatedAt: "2026-12-31T14:50:57.083Z" },
        { slug: "invalid-date", updatedAt: "not-a-date" },
      ],
    });

    const urls = sitemap.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);

    for (const path of [
      "/",
      "/pdfs",
      "/subjects",
      "/syllabus",
      "/pyqs",
      "/about",
      "/share",
      "/requests",
      "/changelog",
      "/analytics",
      "/privacy",
      "/terms",
      "/pdfs/Computer%20Engineering",
      "/pdfs/Computer%20Engineering/1",
      "/subjects/Computer%20Engineering/1",
      "/subjects/Computer%20Engineering/1/data-structures",
      "/notes/operating-system",
    ]) {
      expect(urls).toContain(path === "/" ? SITE_URL : `${SITE_URL}${path}`);
    }

    const note = sitemap.find(
      (entry) => entry.url === `${SITE_URL}/notes/operating-system`
    );
    expect(note?.lastModified).toEqual(
      new Date("2026-12-31T14:50:57.083Z")
    );

    const invalidDate = sitemap.find(
      (entry) => entry.url === `${SITE_URL}/notes/invalid-date`
    );
    expect(invalidDate?.lastModified).toBeUndefined();

    for (const privatePath of [
      "/admin",
      "/contribute",
      "/design-preview",
      "/favorites",
      "/feedback",
      "/handler/sign-in",
      "/offline",
      "/submissions",
      "/users",
    ]) {
      expect(urls.some((url) => url.startsWith(`${SITE_URL}${privatePath}`))).toBe(
        false
      );
    }
  });

  test("still serves static and branch routes when the directory is unavailable", () => {
    const sitemap = buildSitemap({ directory: null });
    const urls = sitemap.map((entry) => entry.url);

    expect(urls).toContain(SITE_URL);
    expect(urls).toContain(`${SITE_URL}/pdfs/BIT/8`);
    expect(urls).toContain(`${SITE_URL}/subjects`);
    expect(urls.some((url) => url.includes("/subjects/BIT/"))).toBe(false);
    expect(sitemap.find((entry) => entry.url === SITE_URL)).toMatchObject({
      changeFrequency: "daily",
      priority: 1,
    });
  });
});
