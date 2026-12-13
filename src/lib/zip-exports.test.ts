import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterAll, beforeEach, describe, expect, it } from "vitest";

import {
  accounts,
  favoriteLists,
  favorites,
  galleries,
  media,
  visitors,
  zipExports,
} from "@/db/schema";
import { createVisitorToken } from "@/lib/favorites";
import { createTestDb, resetDb, linkAccountMedia } from "@/test/db";
import { FakeMailer } from "@/lib/mailer";
import { FakeStorage } from "@/lib/storage/fake";
import {
  buildZipExport,
  getZipStatus,
  cleanupExpiredZips,
  partFileName,
  planZipParts,
  requestZipExport,
  resolveZipDownload,
  ZIP_LINK_TTL_MS,
} from "./zip-exports";

const { db, close } = createTestDb();
const storage = new FakeStorage(
  mkdtempSync(path.join(os.tmpdir(), "roses-zip-")),
  "secret",
);
let accountId: string;
let queued: { accountId: string; exportId: string }[];

const ask = (
  slug: string,
  extra: Partial<Parameters<typeof requestZipExport>[1]> = {},
  deps: Partial<Parameters<typeof requestZipExport>[0]> = {},
) =>
  requestZipExport(
    {
      db,
      enqueue: async (p) => void queued.push(p),
      ...deps,
    },
    { slug, size: "web", email: "Gast@Example.com", ...extra },
  );

async function setup(
  galleryValues: Partial<typeof galleries.$inferInsert> = {},
) {
  const [g] = await db
    .insert(galleries)
    .values({
      accountId,
      slug: "anna-ben",
      title: "Anna & Ben",
      status: "published",
      downloadPolicy: "web",
      ...galleryValues,
    })
    .returning();
  const keys: string[] = [];
  for (let i = 1; i <= 2; i++) {
    const [m] = await db
      .insert(media)
      .values({
        accountId,
        type: "photo",
        processingStatus: "ready",
        position: i,
        sizeBytes: 10,
        originalKey: `${accountId}/m${i}/original-1`,
        variants: {
          "2400": {
            key: `${accountId}/m${i}/r1-2400.webp`,
            width: 2400,
            height: 1800,
            size: 6,
          },
        },
      })
      .returning();
    await storage.put(m.originalKey!, Buffer.from(`orig-${i}`));
    await storage.put(
      `${accountId}/m${i}/r1-2400.webp`,
      Buffer.from(`web-${i}`),
    );
    keys.push(m.id);
  }
  await linkAccountMedia(db, g.id);
  return { g, keys };
}

beforeEach(async () => {
  await resetDb(db);
  queued = [];
  const [a] = await db.insert(accounts).values({ name: "A" }).returning();
  accountId = a.id;
});
afterAll(close);

describe("requestZipExport", () => {
  it("stores a normalised request and queues the build", async () => {
    await setup();
    const r = await ask("anna-ben");
    expect(r.ok).toBe(true);
    const [row] = await db.select().from(zipExports);
    expect(row).toMatchObject({
      email: "gast@example.com",
      size: "web",
      status: "pending",
      accountId,
    });
    expect(queued).toEqual([{ accountId, exportId: row.id }]);
  });

  it("refuses unknown, draft and password-locked galleries", async () => {
    expect(await ask("nope")).toEqual({ ok: false, reason: "not_found" });
    await setup({ status: "draft" });
    expect(await ask("anna-ben")).toEqual({ ok: false, reason: "not_found" });
    await resetDb(db);
    const [a] = await db.insert(accounts).values({ name: "A" }).returning();
    accountId = a.id;
    await setup({ passwordHash: "x" });
    expect(await ask("anna-ben")).toEqual({ ok: false, reason: "not_found" });
    expect(queued).toEqual([]);
  });

  it("enforces the download policy for the requested size", async () => {
    await setup({ downloadPolicy: "web" });
    expect(await ask("anna-ben", { size: "original" })).toEqual({
      ok: false,
      reason: "forbidden",
    });
  });

  it("rejects invalid input", async () => {
    await setup();
    await expect(ask("anna-ben", { email: "kaputt" })).rejects.toThrow();
  });

  it("reports an empty gallery", async () => {
    await db
      .insert(galleries)
      .values({ accountId, slug: "leer", title: "Leer", status: "published" });
    expect(await ask("leer")).toEqual({ ok: false, reason: "empty" });
  });
});

describe("buildZipExport", () => {
  const build = async (mailer = new FakeMailer(), now?: Date) => {
    const [row] = await db.select().from(zipExports);
    const result = await buildZipExport(
      { db, storage, mailer, baseUrl: "https://roses.test/", now },
      { accountId: row.accountId, exportId: row.id },
    );
    return { result, row, mailer };
  };

  it("builds a valid archive, stores it privately and mails the link", async () => {
    await setup();
    await ask("anna-ben");
    const { result, row, mailer } = await build();
    expect(result.status).toBe("ready");

    const [done] = await db.select().from(zipExports);
    expect(done.status).toBe("ready");
    expect(done.parts).toEqual([
      { key: `${accountId}/zips/${row.id}-1.zip`, bytes: expect.any(Number) },
    ]);

    const mail = mailer.lastTo("gast@example.com");
    expect(mail?.text).toContain(
      `https://roses.test/api/g/anna-ben/zip/${row.id}`,
    );

    const file = path.join(
      mkdtempSync(path.join(os.tmpdir(), "roses-zipout-")),
      "x.zip",
    );
    writeFileSync(file, await storage.get(done.parts[0].key));
    const names = execFileSync("unzip", ["-Z1", file], { encoding: "utf8" });
    expect(names.trim().split("\n")).toEqual([
      "anna-ben-1.webp",
      "anna-ben-2.webp",
    ]);
    expect(
      execFileSync("unzip", ["-p", file, "anna-ben-2.webp"], {
        encoding: "utf8",
      }),
    ).toBe("web-2");
  });

  it("packs originals when requested and allowed", async () => {
    await setup({ downloadPolicy: "original" });
    await ask("anna-ben", { size: "original" });
    const { row } = await build();
    const [done] = await db.select().from(zipExports);
    expect(done.status).toBe("ready");
    expect((await storage.head(done.parts[0].key))?.size).toBeGreaterThan(0);
    expect(row.size).toBe("original");
  });

  it("builds a direct download without an address and sends no mail", async () => {
    await setup();
    await ask("anna-ben", { email: undefined });
    const [row] = await db.select().from(zipExports);
    expect(row.email).toBe("");
    expect(
      await getZipStatus({ db }, { slug: "anna-ben", exportId: row.id }),
    ).toEqual({ status: "pending", parts: 0 });
    const { result, mailer } = await build();
    expect(result.status).toBe("ready");
    expect(mailer.outbox).toHaveLength(0);
    expect(
      await getZipStatus({ db }, { slug: "anna-ben", exportId: row.id }),
    ).toEqual({ status: "ready", parts: 1 });
    expect(
      await getZipStatus({ db }, { slug: "other", exportId: row.id }),
    ).toEqual({ status: "gone", parts: 0 });
    expect(
      await resolveZipDownload(
        { db, storage },
        { slug: "anna-ben", exportId: row.id },
      ),
    ).toMatchObject({ ok: true });
  });

  it("does not rebuild on retry but sends the mail again", async () => {
    await setup();
    await ask("anna-ben");
    await build();
    const second = await build();
    expect(second.mailer.outbox).toHaveLength(1);
    const [done] = await db.select().from(zipExports);
    expect(done.status).toBe("ready");
  });

  it("fails when the policy was tightened after the request", async () => {
    const { g } = await setup();
    await ask("anna-ben");
    await db
      .update(galleries)
      .set({ downloadPolicy: "none" })
      .where(eqId(g.id));
    const { result, mailer } = await build();
    expect(result.status).toBe("failed");
    expect(mailer.outbox).toHaveLength(0);
    expect((await db.select().from(zipExports))[0].status).toBe("failed");
  });
});

import { eq } from "drizzle-orm";
const eqId = (id: string) => eq(galleries.id, id);

describe("resolveZipDownload", () => {
  async function ready() {
    await setup();
    await ask("anna-ben");
    const [row] = await db.select().from(zipExports);
    await buildZipExport(
      {
        db,
        storage,
        mailer: new FakeMailer(),
        baseUrl: "https://roses.test",
      },
      { accountId, exportId: row.id },
    );
    return row.id;
  }

  it("signs a short-lived URL for a finished archive", async () => {
    const id = await ready();
    const r = await resolveZipDownload(
      { db, storage },
      { slug: "anna-ben", exportId: id },
    );
    expect(r.ok && r.url).toContain(`${id}-1.zip`);
    expect(r.ok && r.url).toContain("anna-ben.zip");
  });

  it("refuses a wrong slug, an expired link, an unpublished gallery and junk ids", async () => {
    const id = await ready();
    const ok = { db, storage };
    expect(
      await resolveZipDownload(ok, { slug: "anders", exportId: id }),
    ).toEqual({ ok: false });
    expect(
      await resolveZipDownload(ok, { slug: "anna-ben", exportId: "x" }),
    ).toEqual({ ok: false });
    expect(
      await resolveZipDownload(
        { ...ok, now: new Date(Date.now() + ZIP_LINK_TTL_MS + 1000) },
        { slug: "anna-ben", exportId: id },
      ),
    ).toEqual({ ok: false });
    await db.update(galleries).set({ status: "archived" });
    expect(
      await resolveZipDownload(ok, { slug: "anna-ben", exportId: id }),
    ).toEqual({ ok: false });
  });

  it("does not serve an archive that is still pending", async () => {
    await setup();
    await ask("anna-ben");
    const [row] = await db.select().from(zipExports);
    expect(
      await resolveZipDownload(
        { db, storage },
        { slug: "anna-ben", exportId: row.id },
      ),
    ).toEqual({ ok: false });
  });
});

describe("cleanupExpiredZips", () => {
  it("removes expired archives from storage and the table", async () => {
    await setup();
    await ask("anna-ben");
    const [row] = await db.select().from(zipExports);
    await buildZipExport(
      {
        db,
        storage,
        mailer: new FakeMailer(),
        baseUrl: "https://roses.test",
      },
      { accountId, exportId: row.id },
    );
    const [ready] = await db.select().from(zipExports);
    const later = new Date(Date.now() + ZIP_LINK_TTL_MS + 1000);
    expect(await cleanupExpiredZips({ db, storage }, new Date())).toEqual({
      removed: 0,
    });
    expect(await cleanupExpiredZips({ db, storage }, later)).toEqual({
      removed: 1,
    });
    expect(await storage.head(ready.parts[0].key)).toBeNull();
    expect(await db.select().from(zipExports)).toHaveLength(0);
  });
});

describe("planZipParts", () => {
  const f = (bytes: number) => ({ bytes });
  it("fills parts up to the byte limit, in order", () => {
    expect(planZipParts([f(4), f(4), f(4), f(1)], 9)).toEqual([
      [f(4), f(4)],
      [f(4), f(1)],
    ]);
  });
  it("gives an oversized file a part of its own", () => {
    expect(planZipParts([f(2), f(20), f(2)], 9)).toEqual([
      [f(2)],
      [f(20)],
      [f(2)],
    ]);
  });
  it("respects the entry limit and handles nothing", () => {
    expect(planZipParts([f(1), f(1), f(1)], 100, 2)).toHaveLength(2);
    expect(planZipParts([], 9)).toEqual([]);
  });
  it("names parts only when there are several", () => {
    expect(partFileName("anna-ben", 1, 1)).toBe("anna-ben.zip");
    expect(partFileName("anna-ben", 2, 3)).toBe("anna-ben-teil-2-von-3.zip");
  });
});

describe("large selections (D-170)", () => {
  it("splits into several parts instead of refusing, and mails every part", async () => {
    await setup();
    expect((await ask("anna-ben")).ok).toBe(true);
    const [row] = await db.select().from(zipExports);
    const mailer = new FakeMailer();
    // each web file is 6 bytes: a 6-byte limit means one photo per part
    await buildZipExport(
      { db, storage, mailer, baseUrl: "https://roses.test", partBytes: 6 },
      { accountId, exportId: row.id },
    );
    const [done] = await db.select().from(zipExports);
    expect(done.parts).toHaveLength(2);
    expect(
      await getZipStatus({ db }, { slug: "anna-ben", exportId: row.id }),
    ).toEqual({ status: "ready", parts: 2 });
    const text = mailer.lastTo("gast@example.com")?.text ?? "";
    expect(text).toContain(`zip/${row.id}?part=1`);
    expect(text).toContain(`zip/${row.id}?part=2`);

    const second = await resolveZipDownload(
      { db, storage },
      { slug: "anna-ben", exportId: row.id, part: 2 },
    );
    expect(second.ok && decodeURIComponent(second.url)).toContain(
      "anna-ben-teil-2-von-2.zip",
    );
    expect(
      await resolveZipDownload(
        { db, storage },
        { slug: "anna-ben", exportId: row.id, part: 3 },
      ),
    ).toEqual({ ok: false });

    // numbering continues across parts
    const file = path.join(
      mkdtempSync(path.join(os.tmpdir(), "roses-zipout-")),
      "p2.zip",
    );
    writeFileSync(file, await storage.get(done.parts[1].key));
    expect(
      execFileSync("unzip", ["-Z1", file], { encoding: "utf8" }).trim(),
    ).toBe("anna-ben-2.webp");
  });

  it("still serves archives stored before parts existed", async () => {
    await setup();
    await ask("anna-ben");
    const [row] = await db.select().from(zipExports);
    const key = `${accountId}/zips/${row.id}.zip`;
    await storage.put(key, Buffer.from("zip"));
    await db
      .update(zipExports)
      .set({ status: "ready", storageKey: key, sizeBytes: 3 });
    const r = await resolveZipDownload(
      { db, storage },
      { slug: "anna-ben", exportId: row.id },
    );
    expect(r.ok && r.url).toContain(`${row.id}.zip`);
  });
});

describe("favorite lists (D-170)", () => {
  const SECRET = "test-secret-with-enough-length";

  async function withList(name = "Unsere Favoriten") {
    const { g, keys } = await setup();
    const [v] = await db
      .insert(visitors)
      .values({ accountId, galleryId: g.id, role: "guest" })
      .returning();
    const [list] = await db
      .insert(favoriteLists)
      .values({ accountId, visitorId: v.id, name })
      .returning();
    await db
      .insert(favorites)
      .values({ accountId, listId: list.id, mediaId: keys[1] });
    return { g, list, token: createVisitorToken(SECRET, g, v.id) };
  }

  it("packs only the photos of the visitor's own list", async () => {
    const { list, token } = await withList();
    const r = await ask(
      "anna-ben",
      { listId: list.id },
      { accessSecret: SECRET, visitorToken: () => token },
    );
    expect(r.ok).toBe(true);
    const [row] = await db.select().from(zipExports);
    expect(row).toMatchObject({
      listId: list.id,
      fileBase: "anna-ben-unsere-favoriten",
    });
    await buildZipExport(
      { db, storage, mailer: new FakeMailer(), baseUrl: "https://roses.test" },
      { accountId, exportId: row.id },
    );
    const [done] = await db.select().from(zipExports);
    const file = path.join(
      mkdtempSync(path.join(os.tmpdir(), "roses-zipout-")),
      "l.zip",
    );
    writeFileSync(file, await storage.get(done.parts[0].key));
    expect(execFileSync("unzip", ["-p", file], { encoding: "utf8" })).toBe(
      "web-2",
    );
    const url = await resolveZipDownload(
      { db, storage },
      { slug: "anna-ben", exportId: row.id },
    );
    expect(url.ok && decodeURIComponent(url.url)).toContain(
      "anna-ben-unsere-favoriten.zip",
    );
  });

  it("refuses a list without the visitor's token or of someone else", async () => {
    const { g, list } = await withList();
    expect(await ask("anna-ben", { listId: list.id })).toEqual({
      ok: false,
      reason: "no_list",
    });
    const [other] = await db
      .insert(visitors)
      .values({ accountId, galleryId: g.id, role: "guest" })
      .returning();
    expect(
      await ask(
        "anna-ben",
        { listId: list.id },
        {
          accessSecret: SECRET,
          visitorToken: () => createVisitorToken(SECRET, g, other.id),
        },
      ),
    ).toEqual({ ok: false, reason: "no_list" });
    expect(queued).toEqual([]);
  });

  it("reports an empty list", async () => {
    const { list, token } = await withList();
    await db.delete(favorites);
    expect(
      await ask(
        "anna-ben",
        { listId: list.id },
        { accessSecret: SECRET, visitorToken: () => token },
      ),
    ).toEqual({ ok: false, reason: "empty" });
  });
});
