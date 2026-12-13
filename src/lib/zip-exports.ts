import { and, asc, eq, inArray, lte } from "drizzle-orm";
import { z } from "zod";

import type { Db } from "@/db";
import {
  favoriteLists,
  favorites,
  galleries,
  galleryMedia,
  media,
  zipExports,
} from "@/db/schema";
import { allows } from "@/lib/download-policy";
import { recordEvent } from "@/lib/events";
import { findVisibleGallery, photoOriginalExt } from "@/lib/downloads";
import { withExt } from "@/lib/file-extension";
import { parseVisitorToken } from "@/lib/favorites";
import { slugify } from "@/lib/galleries";
import type { Mailer } from "@/lib/mailer";
import type { PhotoVariants } from "@/lib/photos";
import type { Storage } from "@/lib/storage/types";
import { ensureWatermarked, loadStamp } from "@/lib/watermark";
import { buildZip, type ZipEntry } from "@/lib/zip-writer";

export const ZIP_LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/**
 * Each part is assembled in memory (no ZIP64), so it stays well below 4 GB and
 * the worker's memory. Larger selections are split into several parts (D-170).
 */
export const ZIP_PART_BYTES = 1_000_000_000;
/** Entries per part (the classic ZIP format allows 65 535). */
export const ZIP_PART_ENTRIES = 10_000;
export const ZIP_URL_TTL_SECONDS = 60;

export const zipRequestSchema = z.object({
  slug: z.string().min(1).max(200),
  size: z.enum(["web", "original"]),
  /** Omitted for a direct download in the browser (no mail is sent). */
  email: z.email().max(254).optional(),
  /** Only the photos of this favorite list of the visitor (D-170). */
  listId: z.uuid().optional(),
});
export type ZipRequest = z.infer<typeof zipRequestSchema>;

type Gallery = typeof galleries.$inferSelect;
type ZipFile = { key: string; name: string; bytes: number };
export type ZipPart = { key: string; bytes: number };

/**
 * Splits files into consecutive parts of at most `maxBytes` (and
 * `maxEntries`). A single file larger than the limit gets a part of its own.
 */
export function planZipParts<T extends { bytes: number }>(
  files: readonly T[],
  maxBytes = ZIP_PART_BYTES,
  maxEntries = ZIP_PART_ENTRIES,
): T[][] {
  const parts: T[][] = [];
  let current: T[] = [];
  let bytes = 0;
  for (const f of files) {
    if (
      current.length > 0 &&
      (bytes + f.bytes > maxBytes || current.length >= maxEntries)
    ) {
      parts.push(current);
      current = [];
      bytes = 0;
    }
    current.push(f);
    bytes += f.bytes;
  }
  if (current.length > 0) parts.push(current);
  return parts;
}

/**
 * Files a ZIP of the gallery may contain: its ready photos, in gallery order,
 * if the gallery's download policy allows the requested size.
 */
async function selectFiles(
  db: Db,
  gallery: Gallery,
  size: "web" | "original",
  enforcePolicy = true,
  /** Given by the worker only: stamps web sizes of watermarked galleries. */
  storage?: Storage,
  /** Restricts the archive to the photos of one favorite list. */
  listId?: string | null,
): Promise<ZipFile[]> {
  const rows = await db
    .select({ media })
    .from(galleryMedia)
    .innerJoin(media, eq(media.id, galleryMedia.mediaId))
    .where(
      and(
        eq(galleryMedia.accountId, gallery.accountId),
        eq(galleryMedia.galleryId, gallery.id),
        eq(media.type, "photo"),
        eq(media.processingStatus, "ready"),
        listId
          ? inArray(
              media.id,
              db
                .select({ id: favorites.mediaId })
                .from(favorites)
                .where(
                  and(
                    eq(favorites.accountId, gallery.accountId),
                    eq(favorites.listId, listId),
                  ),
                ),
            )
          : undefined,
      ),
    )
    .orderBy(asc(galleryMedia.position), asc(media.createdAt));

  const stamp =
    storage && gallery.watermarkEnabled
      ? await loadStamp(db, gallery.accountId)
      : undefined;
  const files: ZipFile[] = [];
  for (const row of rows) {
    if (enforcePolicy && !allows(gallery.downloadPolicy, size)) continue;
    let key: string | null;
    let bytes: number;
    let ext: string | null = null;
    if (size === "original") {
      key = row.media.originalKey;
      bytes = row.media.sizeBytes;
      // only the worker names files; the request just sums sizes
      if (storage) ext = await photoOriginalExt(storage, row.media);
    } else {
      const [nominal, largest] =
        Object.entries(row.media.variants as PhotoVariants).sort(
          ([a], [b]) => Number(b) - Number(a),
        )[0] ?? [];
      key = largest?.key ?? null;
      bytes = largest?.size ?? 0;
      ext = "webp";
      if (key && storage && gallery.watermarkEnabled) {
        const stamped = await ensureWatermarked(
          { db, storage },
          {
            accountId: gallery.accountId,
            media: row.media,
            width: Number(nominal),
            stamp,
          },
        );
        if (stamped) ({ key, size: bytes } = stamped);
      }
    }
    if (!key) continue;
    files.push({
      key,
      bytes,
      name: withExt(
        `${gallery.slug}-${files.length + 1}${size === "original" ? "-original" : ""}`,
        ext,
      ),
    });
  }
  return files;
}

export type ZipRequestResult =
  | { ok: true; exportId: string }
  | { ok: false; reason: "not_found" | "forbidden" | "empty" | "no_list" };

type RequestDeps = {
  db: Db;
  /** Queues the worker job `build-zip`. */
  enqueue: (payload: { accountId: string; exportId: string }) => Promise<void>;
  accessSecret?: string;
  accessToken?: (galleryId: string) => string | undefined;
  /** Signed visitor token of the gallery (cookie), needed for `listId`. */
  visitorToken?: (galleryId: string) => string | undefined;
  now?: Date;
};

/** The visitor's own list in this gallery, else null. */
async function ownList(deps: RequestDeps, gallery: Gallery, listId: string) {
  if (!deps.accessSecret) return null;
  const visitorId = parseVisitorToken(
    deps.accessSecret,
    gallery,
    deps.visitorToken?.(gallery.id),
  );
  if (!visitorId) return null;
  const [list] = await deps.db
    .select({ id: favoriteLists.id, name: favoriteLists.name })
    .from(favoriteLists)
    .where(
      and(
        eq(favoriteLists.id, listId),
        eq(favoriteLists.accountId, gallery.accountId),
        eq(favoriteLists.visitorId, visitorId),
      ),
    )
    .limit(1);
  return list ?? null;
}

/** Visitor asks for a ZIP; the link arrives by mail once the worker is done. */
export async function requestZipExport(
  deps: RequestDeps,
  input: ZipRequest,
): Promise<ZipRequestResult> {
  const req = zipRequestSchema.parse(input);
  const now = deps.now ?? new Date();
  const gallery = await findVisibleGallery(deps, req.slug, now);
  if (!gallery) return { ok: false, reason: "not_found" };

  const list = req.listId ? await ownList(deps, gallery, req.listId) : null;
  if (req.listId && !list) return { ok: false, reason: "no_list" };

  const files = await selectFiles(
    deps.db,
    gallery,
    req.size,
    true,
    undefined,
    list?.id,
  );
  if (files.length === 0) {
    // Distinguish "downloads are off" from "nothing uploaded yet".
    const anyPolicy = await selectFiles(
      deps.db,
      gallery,
      req.size,
      false,
      undefined,
      list?.id,
    );
    return {
      ok: false,
      reason: anyPolicy.length > 0 ? "forbidden" : "empty",
    };
  }

  const [row] = await deps.db
    .insert(zipExports)
    .values({
      accountId: gallery.accountId,
      galleryId: gallery.id,
      size: req.size,
      listId: list?.id ?? null,
      fileBase: list
        ? `${gallery.slug}-${slugify(list.name) || "liste"}`
        : gallery.slug,
      email: req.email?.trim().toLowerCase() ?? "",
      expiresAt: new Date(now.getTime() + ZIP_LINK_TTL_MS),
    })
    .returning({ id: zipExports.id });
  await deps.enqueue({ accountId: gallery.accountId, exportId: row.id });
  return { ok: true, exportId: row.id };
}

type BuildDeps = {
  db: Db;
  storage: Storage;
  mailer: Mailer;
  baseUrl: string;
  now?: Date;
  /** Tests only: smaller parts. */
  partBytes?: number;
};

export const zipStorageKey = (
  accountId: string,
  exportId: string,
  part: number,
) => `${accountId}/zips/${exportId}-${part}.zip`;

/** Stored parts of an export; archives from before D-170 have one key. */
function partsOf(row: typeof zipExports.$inferSelect): ZipPart[] {
  if (row.parts.length > 0) return row.parts;
  return row.storageKey ? [{ key: row.storageKey, bytes: row.sizeBytes }] : [];
}

/** Download name of one part: „anna-ben.zip“ or „anna-ben-teil-2-von-3.zip“. */
export function partFileName(base: string, part: number, total: number) {
  return total > 1 ? `${base}-teil-${part}-von-${total}.zip` : `${base}.zip`;
}

/**
 * Worker side: assemble the archive, store it privately and mail the link.
 * Safe to retry — an already stored archive is not rebuilt, only the mail is
 * sent again.
 */
export async function buildZipExport(
  {
    db,
    storage,
    mailer,
    baseUrl,
    now = new Date(),
    partBytes = ZIP_PART_BYTES,
  }: BuildDeps,
  input: { accountId: string; exportId: string },
) {
  const [row] = await db
    .select()
    .from(zipExports)
    .where(
      and(
        eq(zipExports.id, input.exportId),
        eq(zipExports.accountId, input.accountId),
      ),
    )
    .limit(1);
  if (!row || row.expiresAt <= now) return { status: "skipped" as const };

  const [gallery] = await db
    .select()
    .from(galleries)
    .where(
      and(
        eq(galleries.id, row.galleryId),
        eq(galleries.accountId, row.accountId),
      ),
    )
    .limit(1);

  const fail = async () => {
    await db
      .update(zipExports)
      .set({ status: "failed" })
      .where(
        and(eq(zipExports.id, row.id), eq(zipExports.accountId, row.accountId)),
      );
    return { status: "failed" as const };
  };
  if (!gallery) return fail();

  let parts = partsOf(row);
  if (parts.length === 0) {
    const files = await selectFiles(
      db,
      gallery,
      row.size,
      true,
      storage,
      row.listId,
    );
    if (files.length === 0) return fail();
    // one part at a time, so memory stays bounded by ZIP_PART_BYTES
    const plan = planZipParts(files, partBytes);
    parts = [];
    for (const [i, group] of plan.entries()) {
      const entries: ZipEntry[] = [];
      for (const f of group) {
        entries.push({ name: f.name, data: await storage.get(f.key) });
      }
      const zip = buildZip(entries);
      const key = zipStorageKey(row.accountId, row.id, i + 1);
      await storage.put(key, zip, "application/zip");
      parts.push({ key, bytes: zip.length });
    }
    await db
      .update(zipExports)
      .set({
        status: "ready",
        parts,
        sizeBytes: parts.reduce((n, p) => n + p.bytes, 0),
      })
      .where(
        and(eq(zipExports.id, row.id), eq(zipExports.accountId, row.accountId)),
      );
  }

  // direct downloads (no address) are fetched by the visitor's browser
  if (!row.email) return { status: "ready" as const };
  const link = `${baseUrl.replace(/\/$/, "")}/api/g/${encodeURIComponent(gallery.slug)}/zip/${row.id}`;
  const until = row.expiresAt.toLocaleDateString("de-DE");
  const links =
    parts.length === 1
      ? `${link}\n`
      : `Wegen der Größe besteht er aus ${parts.length} Teilen – bitte lade alle herunter:\n\n${parts
          .map((_, i) => `Teil ${i + 1}: ${link}?part=${i + 1}`)
          .join("\n")}\n`;
  await mailer.send({
    to: row.email,
    subject: `Dein Download: ${gallery.title}`,
    text: `Dein ZIP-Download für „${gallery.title}“ ist bereit:\n\n${links}\nDer Link ist bis zum ${until} gültig.`,
  });
  return { status: "ready" as const };
}

export type ZipStatus = {
  status: "pending" | "ready" | "failed" | "gone";
  /** Number of parts once ready. */
  parts: number;
};

/** Build progress of an export, for the browser polling a direct download. */
export async function getZipStatus(
  deps: { db: Db; now?: Date },
  input: { slug: string; exportId: string },
): Promise<ZipStatus> {
  const gone = { status: "gone", parts: 0 } as const;
  if (!z.uuid().safeParse(input.exportId).success) return gone;
  const [row] = await deps.db
    .select({ zip: zipExports })
    .from(zipExports)
    .innerJoin(galleries, eq(galleries.id, zipExports.galleryId))
    .where(
      and(eq(zipExports.id, input.exportId), eq(galleries.slug, input.slug)),
    )
    .limit(1);
  if (!row || row.zip.expiresAt <= (deps.now ?? new Date())) return gone;
  if (row.zip.status === "ready") {
    return { status: "ready", parts: partsOf(row.zip).length };
  }
  return {
    status: row.zip.status === "failed" ? "failed" : "pending",
    parts: 0,
  };
}

export type ZipDownloadResult = { ok: true; url: string } | { ok: false };

/**
 * Signed URL for a finished archive. The unguessable export id in the mailed
 * link is the credential (the recipient already passed any gallery password),
 * but the gallery must still be published and the link unexpired.
 */
export async function resolveZipDownload(
  deps: { db: Db; storage: Storage; now?: Date },
  input: { slug: string; exportId: string; part?: number },
): Promise<ZipDownloadResult> {
  if (!z.uuid().safeParse(input.exportId).success) return { ok: false };
  const part = input.part ?? 1;
  if (!Number.isInteger(part) || part < 1) return { ok: false };
  const now = deps.now ?? new Date();
  const [row] = await deps.db
    .select({ zip: zipExports, gallery: galleries })
    .from(zipExports)
    .innerJoin(galleries, eq(galleries.id, zipExports.galleryId))
    .where(
      and(eq(zipExports.id, input.exportId), eq(galleries.slug, input.slug)),
    )
    .limit(1);
  const parts = row ? partsOf(row.zip) : [];
  const stored = parts[part - 1];
  if (
    !row ||
    row.zip.status !== "ready" ||
    !stored ||
    row.zip.expiresAt <= now ||
    row.gallery.status !== "published" ||
    (row.gallery.expiresAt && row.gallery.expiresAt <= now)
  ) {
    return { ok: false };
  }
  const url = await deps.storage.signGet(stored.key, ZIP_URL_TTL_SECONDS, {
    downloadName: partFileName(
      row.zip.fileBase || row.gallery.slug,
      part,
      parts.length,
    ),
  });
  await recordEvent(deps.db, row.gallery, "download");
  return { ok: true, url };
}

/** Housekeeping: drops expired archives from storage and their rows. */
export async function cleanupExpiredZips(
  { db, storage }: { db: Db; storage: Storage },
  now: Date = new Date(),
) {
  const expired = await db
    .select()
    .from(zipExports)
    .where(lte(zipExports.expiresAt, now));
  for (const row of expired) {
    for (const p of partsOf(row)) await storage.delete(p.key);
  }
  if (expired.length > 0) {
    await db.delete(zipExports).where(
      inArray(
        zipExports.id,
        expired.map((r) => r.id),
      ),
    );
  }
  return { removed: expired.length };
}
