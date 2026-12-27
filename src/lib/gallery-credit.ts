import { eq, sql } from "drizzle-orm";
import { z } from "zod";

import type { Db } from "@/db";
import { accounts } from "@/db/schema";

// Hinweis „Erstellt mit Roses Gallery“ am Ende der Galerien (D-174). Neue
// Konten starten mit dem Hinweis; fehlt der Schlüssel (ältere Konten), bleibt
// er aus, bis das Studio ihn selbst einschaltet.
export const NEW_ACCOUNT_BRANDING = { galleryCredit: true };

export function showsGalleryCredit(
  branding: Record<string, unknown> | undefined,
): boolean {
  return branding?.galleryCredit === true;
}

export async function saveGalleryCredit(
  deps: { db: Db; accountId: string },
  input: unknown,
) {
  const galleryCredit = z.boolean().parse(input);
  // merge in the database, so logo and contact data are never overwritten
  await deps.db
    .update(accounts)
    .set({
      branding: sql`${accounts.branding} || ${JSON.stringify({ galleryCredit })}::jsonb`,
    })
    .where(eq(accounts.id, deps.accountId));
}
