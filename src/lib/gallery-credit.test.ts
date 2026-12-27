import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { accounts } from "@/db/schema";
import { createTestDb, resetDb } from "@/test/db";
import { createAuthAdapter } from "./auth-adapter";
import { saveGalleryCredit, showsGalleryCredit } from "./gallery-credit";

const { db, close } = createTestDb();
beforeEach(() => resetDb(db));
afterAll(() => close());

const brandingOf = async (id: string) =>
  (await db.select().from(accounts).where(eq(accounts.id, id)))[0].branding;

describe("gallery credit", () => {
  it("is off for accounts that never chose", () => {
    expect(showsGalleryCredit({})).toBe(false);
    expect(showsGalleryCredit(undefined)).toBe(false);
    expect(showsGalleryCredit({ galleryCredit: "true" })).toBe(false);
  });

  it("is on for newly registered accounts", async () => {
    await createAuthAdapter(db).createUser!({
      id: "ignored",
      email: "neu@example.de",
      emailVerified: null,
    });
    const [account] = await db.select().from(accounts);
    expect(showsGalleryCredit(account.branding)).toBe(true);
  });

  it("saves only this setting and only for the own account", async () => {
    const [a, b] = await db
      .insert(accounts)
      .values([
        { name: "A", branding: { logoKey: "a/logo.png" } },
        { name: "B" },
      ])
      .returning();
    await saveGalleryCredit({ db, accountId: a.id }, true);
    expect(await brandingOf(a.id)).toEqual({
      logoKey: "a/logo.png",
      galleryCredit: true,
    });
    expect(await brandingOf(b.id)).toEqual({});
    await saveGalleryCredit({ db, accountId: a.id }, false);
    expect(showsGalleryCredit(await brandingOf(a.id))).toBe(false);
  });
});
