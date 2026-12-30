import { describe, expect, test } from "bun:test";

import {
  ADMIN_USER_SELECT,
  ADMIN_USERS_DEFAULT_PAGE_SIZE,
  ADMIN_USERS_UNNAMED,
  DIRECTORY_USER_SELECT,
  parseAdminUsersQuery,
  parseCachedUsersDirectoryPage,
  serializeAdminUser,
  serializeAdminUsers,
  serializeDirectoryUser,
  serializeDirectoryUsers,
  usersDirectoryCacheKey,
  usersDirectoryCachePattern,
} from "@/lib/adminUsers";

describe("database field allow-lists", () => {
  test("never selects emails, Stack IDs, internal IDs, or moderation internals", () => {
    const sensitiveKeys = [
      "email",
      "stackID",
      "id",
      "homeLayout",
      "suspendedBy",
      "suspensionReason",
    ];
    const directoryKeys = Object.keys(DIRECTORY_USER_SELECT).sort();
    const adminKeys = Object.keys(ADMIN_USER_SELECT).sort();

    expect(directoryKeys).toEqual(["displayName", "profileImageUrl"]);
    expect(adminKeys).toEqual([
      "createdAt",
      "displayName",
      "lastSeenAt",
      "profileImageUrl",
      "role",
      "status",
      "suspendedAt",
      "suspendedUntil",
    ]);
    for (const key of sensitiveKeys) {
      expect(directoryKeys).not.toContain(key);
      expect(adminKeys).not.toContain(key);
    }
  });
});

describe("user directory serialization", () => {
  test("copies only safe public fields for non-admin viewers", () => {
    const raw = {
      displayName: " Sita Sharma ",
      profileImageUrl: "https://example.com/avatar.png",
      role: "ADMIN",
      status: "BANNED",
      createdAt: new Date("2026-01-02T03:04:05.000Z"),
      lastSeenAt: new Date("2026-02-03T04:05:06.000Z"),
      suspendedAt: new Date("2026-03-01T00:00:00.000Z"),
      suspendedUntil: new Date("2026-04-01T00:00:00.000Z"),
      email: "sita@example.com",
      stackID: "stack-secret",
      id: "cuid-secret",
      homeLayout: { widget: "secret" },
      suspendedBy: "admin-cuid-secret",
      suspensionReason: "contact sita@example.com",
    };

    const view = serializeDirectoryUser(raw);

    expect(view).toEqual({
      displayName: "Sita Sharma",
      profileImageUrl: "https://example.com/avatar.png",
    });
    expect(Object.keys(view).sort()).toEqual([
      "displayName",
      "profileImageUrl",
    ]);
    const json = JSON.stringify(view);
    expect(json).not.toContain("sita@example.com");
    expect(json).not.toContain("stack-secret");
    expect(json).not.toContain("cuid-secret");
    expect(json).not.toContain("admin-cuid-secret");
  });

  test("admin serialization exposes only allow-listed safe fields", () => {
    const raw = {
      displayName: "Admin User",
      profileImageUrl: "https://example.com/admin.png",
      role: "ADMIN",
      status: "SUSPENDED",
      createdAt: new Date("2026-01-02T03:04:05.000Z"),
      lastSeenAt: "2026-02-03T04:05:06.000Z",
      suspendedAt: new Date("2026-03-01T00:00:00.000Z"),
      suspendedUntil: "2026-04-01T00:00:00.000Z",
      email: "admin@example.com",
      stackID: "stack-admin-secret",
      id: "admin-cuid-secret",
      homeLayout: { widget: "secret" },
      suspendedBy: "another-admin-cuid",
      suspensionReason: "contact admin@example.com",
    };

    const view = serializeAdminUser(raw);

    expect(view).toEqual({
      displayName: "Admin User",
      profileImageUrl: "https://example.com/admin.png",
      role: "ADMIN",
      status: "SUSPENDED",
      createdAt: "2026-01-02T03:04:05.000Z",
      lastSeenAt: "2026-02-03T04:05:06.000Z",
      suspendedAt: "2026-03-01T00:00:00.000Z",
      suspendedUntil: "2026-04-01T00:00:00.000Z",
    });
    expect(Object.keys(view).sort()).toEqual([
      "createdAt",
      "displayName",
      "lastSeenAt",
      "profileImageUrl",
      "role",
      "status",
      "suspendedAt",
      "suspendedUntil",
    ]);
    const json = JSON.stringify(view);
    expect(json).not.toContain("admin@example.com");
    expect(json).not.toContain("stack-admin-secret");
    expect(json).not.toContain("admin-cuid-secret");
    expect(json).not.toContain("another-admin-cuid");
  });

  test("handles missing, email-like, long, and malformed user data defensively", () => {
    expect(
      serializeDirectoryUser({
        displayName: null,
        profileImageUrl: "javascript:alert(1)",
      })
    ).toEqual({
      displayName: ADMIN_USERS_UNNAMED,
      profileImageUrl: null,
    });

    expect(
      serializeDirectoryUser({
        displayName: "Contact sita@example.com",
        profileImageUrl: "https://127.0.0.1/avatar.png",
      })
    ).toEqual({
      displayName: ADMIN_USERS_UNNAMED,
      profileImageUrl: null,
    });

    const longName = serializeDirectoryUser({
      displayName: "a".repeat(200),
    });
    expect(longName.displayName.length).toBe(80);

    const admin = serializeAdminUser({
      displayName: "  Sita\u0000   Sharma  ",
      role: "SUPERADMIN",
      status: "DELETED",
      createdAt: "not-a-date",
      lastSeenAt: null,
      suspendedAt: {},
      suspendedUntil: "",
    });
    expect(admin.displayName).toBe("Sita Sharma");
    expect(admin.role).toBe("USER");
    expect(admin.status).toBe("ACTIVE");
    expect(admin.createdAt).toBeNull();
    expect(admin.lastSeenAt).toBeNull();
    expect(admin.suspendedAt).toBeNull();
    expect(admin.suspendedUntil).toBeNull();
  });

  test("keeps duplicate display names distinct as rows without leaking IDs", () => {
    const first = {
      displayName: "Same Name",
      role: "USER",
      status: "ACTIVE",
      id: "secret-one",
    };
    const second = {
      displayName: "Same Name",
      role: "USER",
      status: "ACTIVE",
      id: "secret-two",
    };
    const views = serializeAdminUsers([first, second]);

    expect(views).toHaveLength(2);
    expect(views[0].displayName).toBe("Same Name");
    expect(views[1].displayName).toBe("Same Name");
    expect(JSON.stringify(views)).not.toContain("secret-");
  });

  test("directory batch serializer strips extra fields from every row", () => {
    const first = {
      displayName: "One",
      profileImageUrl: null,
      email: "one@example.com",
    };
    const second = {
      displayName: "Two",
      profileImageUrl: null,
      email: "two@example.com",
    };
    const views = serializeDirectoryUsers([first, second]);
    expect(views).toEqual([
      { displayName: "One", profileImageUrl: null },
      { displayName: "Two", profileImageUrl: null },
    ]);
    expect(JSON.stringify(views)).not.toContain("@example.com");
  });
});

describe("users directory cache", () => {
  test("clears every directory entry with one shared prefix pattern", () => {
    expect(usersDirectoryCachePattern()).toBe("users:directory:v1:*");
  });

  test("separates admin and directory scopes and normalizes queries", () => {
    const base = { page: 1, limit: 20, search: "Sita" };
    const adminKey = usersDirectoryCacheKey({ ...base, isAdmin: true });
    const directoryKey = usersDirectoryCacheKey({ ...base, isAdmin: false });

    expect(adminKey).toContain("users:directory:v1:admin:");
    expect(directoryKey).toContain("users:directory:v1:directory:");
    expect(adminKey).not.toBe(directoryKey);
    expect(
      usersDirectoryCacheKey({ ...base, isAdmin: true, search: "  sita  " })
    ).toBe(adminKey);
    expect(
      usersDirectoryCacheKey({ ...base, isAdmin: true, role: "ADMIN" })
    ).not.toBe(adminKey);
    expect(
      usersDirectoryCacheKey({ ...base, isAdmin: false, role: "ADMIN" })
    ).toBe(directoryKey);
    expect(
      usersDirectoryCacheKey({ ...base, isAdmin: true, search: "" })
    ).not.toBe(
      usersDirectoryCacheKey({ ...base, isAdmin: true, search: "-" })
    );
    expect(
      usersDirectoryCacheKey({ ...base, isAdmin: true, search: "a:b" })
    ).toContain("a%3ab");
  });

  test("validates and re-sanitizes cached admin payloads", () => {
    const cached = parseCachedUsersDirectoryPage(
      {
        data: [
          {
            displayName: " Sita Sharma ",
            profileImageUrl: "https://example.com/sita.png",
            role: "ADMIN",
            status: "ACTIVE",
            createdAt: "2026-01-02T03:04:05.000Z",
            lastSeenAt: "2026-02-03T04:05:06.000Z",
            suspendedAt: null,
            suspendedUntil: null,
            email: "sita@example.com",
            id: "cuid-secret",
          },
        ],
        pagination: {
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
        },
      },
      true
    );

    expect(cached).not.toBeNull();
    expect(cached?.data[0]).toEqual({
      displayName: "Sita Sharma",
      profileImageUrl: "https://example.com/sita.png",
      role: "ADMIN",
      status: "ACTIVE",
      createdAt: "2026-01-02T03:04:05.000Z",
      lastSeenAt: "2026-02-03T04:05:06.000Z",
      suspendedAt: null,
      suspendedUntil: null,
    });
    expect(JSON.stringify(cached)).not.toContain("sita@example.com");
    expect(JSON.stringify(cached)).not.toContain("cuid-secret");
  });

  test("drops admin-only fields when a cached payload is read for normal users", () => {
    const cached = parseCachedUsersDirectoryPage(
      {
        data: [
          {
            displayName: "Sita Sharma",
            profileImageUrl: "https://example.com/sita.png",
            role: "ADMIN",
            status: "BANNED",
            createdAt: "2026-01-02T03:04:05.000Z",
            lastSeenAt: "2026-02-03T04:05:06.000Z",
            suspendedAt: "2026-03-01T00:00:00.000Z",
            suspendedUntil: "2026-04-01T00:00:00.000Z",
          },
        ],
        pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
      false
    );

    expect(cached?.data[0]).toEqual({
      displayName: "Sita Sharma",
      profileImageUrl: "https://example.com/sita.png",
    });
    expect(Object.keys(cached?.data[0] ?? {}).sort()).toEqual([
      "displayName",
      "profileImageUrl",
    ]);
  });

  test("treats malformed cached payloads as misses", () => {
    const validPagination = { page: 1, limit: 20, total: 1, totalPages: 1 };
    for (const value of [
      null,
      "bad",
      {},
      { data: "not-array", pagination: validPagination },
      { data: [], pagination: null },
      { data: [], pagination: { ...validPagination, page: 0 } },
      { data: [], pagination: { ...validPagination, limit: 101 } },
      { data: [], pagination: { ...validPagination, total: -1 } },
      { data: [null], pagination: validPagination },
      {
        data: Array.from({ length: 101 }, () => ({ displayName: "User" })),
        pagination: validPagination,
      },
    ]) {
      expect(parseCachedUsersDirectoryPage(value, true)).toBeNull();
    }
  });
});

describe("parseAdminUsersQuery", () => {
  test("applies safe defaults", () => {
    const parsed = parseAdminUsersQuery(new URLSearchParams());
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({
      page: 1,
      limit: ADMIN_USERS_DEFAULT_PAGE_SIZE,
      search: "",
    });
  });

  test("parses valid pagination, search, role, and status filters", () => {
    const parsed = parseAdminUsersQuery(
      new URLSearchParams({
        page: "3",
        limit: "50",
        search: "  Sita   Sharma\u0007 ",
        role: "ADMIN",
        status: "SUSPENDED",
      })
    );
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({
      page: 3,
      limit: 50,
      search: "Sita Sharma",
      role: "ADMIN",
      status: "SUSPENDED",
    });
  });

  test("ignores unrelated query parameters instead of passing them through", () => {
    const parsed = parseAdminUsersQuery(
      new URLSearchParams({
        search: "Sita",
        email: "sita@example.com",
        stackID: "stack-secret",
        id: "cuid-secret",
      })
    );
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({
      page: 1,
      limit: ADMIN_USERS_DEFAULT_PAGE_SIZE,
      search: "Sita",
    });
    expect(JSON.stringify(parsed.data)).not.toContain("sita@example.com");
    expect(JSON.stringify(parsed.data)).not.toContain("stack-secret");
    expect(JSON.stringify(parsed.data)).not.toContain("cuid-secret");
  });

  test("rejects out-of-range, non-numeric, and unknown query values", () => {
    for (const query of [
      "page=0",
      "page=-1",
      "page=1.5",
      "page=abc",
      "page=1001",
      "limit=0",
      "limit=101",
      "limit=1.5",
      "search=" + "a".repeat(81),
      "role=SUPERADMIN",
      "status=DELETED",
      "role=",
      "status=",
    ]) {
      expect(parseAdminUsersQuery(new URLSearchParams(query)).success).toBe(
        false
      );
    }
  });
});
