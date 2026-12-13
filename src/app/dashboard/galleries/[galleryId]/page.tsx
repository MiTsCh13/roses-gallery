import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/db";
import { tenantDb } from "@/db/tenant";
import { deliveryDraft, listDeliveries } from "@/lib/delivery-mail";
import { serverEnv } from "@/lib/env";
import { DOWNLOAD_POLICIES } from "@/lib/download-policy";
import { readWatermarkConfig } from "@/lib/watermark";
import { WatermarkForm } from "@/components/watermark-form";
import { EVENT_TYPES, galleryStats } from "@/lib/events";
import { galleryFavorites } from "@/lib/favorites-overview";
import { requireAccount } from "@/lib/session";
import { AutoRefresh } from "@/components/auto-refresh";
import { CopyLinkButton } from "@/components/gallery-editor/copy-link-button";
import { DesignFields } from "@/components/gallery-editor/design-fields";
import { EditorState } from "@/components/gallery-editor/editor-state";
import { LivePreview } from "@/components/gallery-editor/live-preview";
import {
  DescriptionField,
  TitleField,
} from "@/components/gallery-editor/title-field";
import { logoUrl } from "@/lib/branding";
import { galleryDesign } from "@/lib/gallery-design";
import { getStorage } from "@/lib/storage";
import { DialogButton } from "@/components/dialog-button";
import { previewTiles } from "@/lib/design-preview";
import { GalleryMediaPanel } from "@/components/gallery-media-panel";
import { listAddableMedia, listGalleryMedia } from "@/lib/library";
import {
  removeLogoAction,
  saveWatermarkAction,
  publishGalleryAction,
  sendDeliveryMailAction,
  setGalleryPasswordAction,
  updateGalleryAction,
} from "../actions";

function Block({
  id,
  title,
  className,
  open = true,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details
      id={id}
      open={open}
      className="group rounded-xl border bg-card p-4"
    >
      <summary className="cursor-pointer text-base font-medium">
        {title}
      </summary>
      <div className={`mt-4 space-y-3 ${className ?? ""}`}>{children}</div>
    </details>
  );
}

const STATUSES = ["draft", "published", "expired", "archived"] as const;
const isoDay = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

async function GalleryContent({
  params,
  searchParams,
}: {
  params: Promise<{ galleryId: string }>;
  searchParams: Promise<{
    error?: string;
    saved?: string;
    published?: string;
    sent?: string;
    failed?: string;
  }>;
}) {
  await connection();
  const [
    { galleryId },
    { error, saved, published, sent, failed },
    { account },
    t,
  ] = await Promise.all([
    params,
    searchParams,
    requireAccount(),
    getTranslations("Galleries"),
  ]);
  if (!z.uuid().safeParse(galleryId).success) notFound();
  const tenant = tenantDb(db(), account.id);
  const gallery = await tenant.galleries.get(galleryId);
  if (!gallery) notFound();

  const [inGallery, addable, libraryFolders] = await Promise.all([
    listGalleryMedia({ db: db(), accountId: account.id }, gallery.id),
    listAddableMedia({ db: db(), accountId: account.id }, gallery.id),
    tenant.folders.list(),
  ]);
  const design = await galleryDesign(
    { db: db(), accountId: account.id },
    gallery.id,
  );
  const logo = await logoUrl({
    db: db(),
    accountId: account.id,
    storage: getStorage(),
  });
  const watermark = readWatermarkConfig(account.branding);
  const deliveries = await listDeliveries(db(), account.id, gallery.id);
  const draft = deliveryDraft({
    title: gallery.title,
    link: `${(serverEnv().AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "")}/g/${gallery.slug}`,
    creator: account.name,
    hasPassword: Boolean(gallery.passwordHash),
  });
  const FORM = "gallery-form";
  // status alone is not enough: a published gallery past its date is closed too
  const isPublic =
    gallery.status === "published" &&
    !(gallery.expiresAt && gallery.expiresAt <= new Date());
  const publicPath = `/g/${gallery.slug}`;
  const coverUrl =
    gallery.coverMediaId && inGallery.some((m) => m.id === gallery.coverMediaId)
      ? `/api/library/thumb/${gallery.coverMediaId}?size=large`
      : undefined;
  const [stats7, stats30, favoriteLists] = await Promise.all([
    galleryStats(db(), account.id, gallery.id, 7),
    galleryStats(db(), account.id, gallery.id, 30),
    galleryFavorites({ db: db(), accountId: account.id }, gallery.id),
  ]);

  return (
    <EditorState
      initialTitle={gallery.title}
      initialDescription={gallery.description ?? ""}
      initialThemeId={design.themeId}
      initialConfig={design.config}
      themes={design.themes}
    >
      <AutoRefresh
        active={inGallery.some(
          (m) =>
            m.processingStatus !== "ready" && m.processingStatus !== "failed",
        )}
      />
      <form id={FORM} action={updateGalleryAction}>
        <input type="hidden" name="galleryId" value={gallery.id} />
        <input type="hidden" name="slug" value={gallery.slug} />
      </form>
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-6 py-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Link href="/dashboard/galleries" className="text-sm underline">
            {t("back")}
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            {gallery.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" form={FORM}>
              {t("save")}
            </Button>
            <DialogButton
              label={t("deliveryOpen")}
              title={t("deliveryTitle")}
              closeLabel={t("close")}
            >
              <p className="text-sm text-muted-foreground">
                {t("deliveryHint")}
              </p>
              <form action={sendDeliveryMailAction} className="space-y-3">
                <input type="hidden" name="galleryId" value={gallery.id} />
                {!isPublic && (
                  <label className="flex items-start gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-950">
                    <input
                      type="checkbox"
                      name="publish"
                      defaultChecked
                      className="mt-0.5"
                    />
                    <span>{t("deliveryPublish")}</span>
                  </label>
                )}
                <label className="block space-y-1 text-sm">
                  <span>{t("deliveryRecipients")}</span>
                  <textarea
                    name="recipients"
                    required
                    rows={2}
                    maxLength={2000}
                    className="w-full rounded-md border bg-transparent px-3 py-2"
                  />
                </label>
                <label className="block space-y-1 text-sm">
                  <span>{t("deliverySubject")}</span>
                  <Input
                    name="subject"
                    required
                    maxLength={200}
                    defaultValue={draft.subject}
                  />
                </label>
                <label className="block space-y-1 text-sm">
                  <span>{t("deliveryBody")}</span>
                  <textarea
                    name="body"
                    required
                    rows={10}
                    maxLength={5000}
                    defaultValue={draft.body}
                    className="w-full rounded-md border bg-transparent px-3 py-2"
                  />
                </label>
                <Button type="submit">{t("deliverySend")}</Button>
              </form>
              <h3 className="text-sm font-medium">{t("deliveryLog")}</h3>
              {deliveries.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("deliveryLogEmpty")}
                </p>
              ) : (
                <ul className="space-y-1 text-sm" data-testid="delivery-log">
                  {deliveries.map((d) => (
                    <li key={d.id}>
                      {d.recipient} – {t(`deliveryStatus.${d.status}`)} (
                      {d.createdAt.toLocaleString("de-DE")})
                    </li>
                  ))}
                </ul>
              )}
            </DialogButton>
            <CopyLinkButton path={publicPath} />
          </div>
          {!isPublic && (
            <div
              data-testid="draft-notice"
              className="flex flex-col gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
            >
              <p>
                {t("draftNotice", {
                  // published but past its expiry date counts as expired
                  status: t(
                    `status.${gallery.status === "published" ? "expired" : gallery.status}`,
                  ),
                })}
              </p>
              {gallery.status !== "published" && (
                <form action={publishGalleryAction}>
                  <input type="hidden" name="galleryId" value={gallery.id} />
                  <Button type="submit" size="sm">
                    {t("publishNow")}
                  </Button>
                </form>
              )}
            </div>
          )}
          {published && (
            <p role="status" className="text-sm text-muted-foreground">
              {t("publishedNow")}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {t.has(`error.${error}`)
                ? t(`error.${error}`)
                : t("error.invalid")}
            </p>
          )}
          {saved && (
            <p role="status" className="text-sm text-muted-foreground">
              {t("saved")}
            </p>
          )}

          {sent !== undefined && (
            <p role="status" className="text-sm text-muted-foreground">
              {t("deliverySent", { sent: Number(sent) || 0 })}
              {Number(failed) > 0 &&
                ` ${t("deliveryFailed", { failed: Number(failed) })}`}
            </p>
          )}

          <Block id="general-block" title={t("blockGeneral")} open>
            <label className="block space-y-1 text-sm">
              <span>{t("fieldTitle")}</span>
              <TitleField form={FORM} />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t("fieldDescription")}</span>
              <DescriptionField form={FORM} label={t("fieldDescription")} />
              <span className="block text-xs text-muted-foreground">
                {t("descriptionHint")}
              </span>
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t("fieldEventDate")}</span>
              <Input
                form={FORM}
                name="eventDate"
                type="date"
                defaultValue={isoDay(gallery.eventDate)}
              />
            </label>
          </Block>

          <Block
            id="design-block"
            title={t("design")}
            open={saved !== undefined || !!error}
          >
            <DesignFields
              form={FORM}
              galleryId={gallery.id}
              logoUrl={logo ?? undefined}
              removeLogoAction={removeLogoAction}
            />
          </Block>

          <Block
            id="password-title"
            className="max-w-md space-y-3"
            title={t("passwordTitle")}
          >
            <p className="text-sm text-muted-foreground">
              {gallery.passwordHash ? t("passwordOn") : t("passwordOff")}
            </p>
            <form
              action={setGalleryPasswordAction}
              className="flex flex-wrap gap-2"
            >
              <input type="hidden" name="galleryId" value={gallery.id} />
              <Input
                name="password"
                type="password"
                required
                minLength={6}
                maxLength={200}
                autoComplete="new-password"
                placeholder={t("passwordNew")}
                aria-label={t("passwordNew")}
                className="max-w-xs"
              />
              <Button type="submit" variant="outline">
                {t("passwordSet")}
              </Button>
            </form>
            {gallery.passwordHash && (
              <form action={setGalleryPasswordAction}>
                <input type="hidden" name="galleryId" value={gallery.id} />
                <input type="hidden" name="intent" value="remove" />
                <Button type="submit" variant="ghost">
                  {t("passwordRemove")}
                </Button>
              </form>
            )}
          </Block>

          <Block id="access-block" title={t("blockAccess")} open>
            <label className="block space-y-1 text-sm">
              <span>{t("fieldExpiresAt")}</span>
              <Input
                form={FORM}
                name="expiresAt"
                type="date"
                defaultValue={isoDay(gallery.expiresAt)}
              />
              <span className="block text-xs text-muted-foreground">
                {t("expiresHint")}
              </span>
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t("fieldStatus")}</span>
              <select
                form={FORM}
                name="status"
                defaultValue={gallery.status}
                className="h-9 w-full rounded-md border bg-transparent px-3"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`status.${s}`)}
                  </option>
                ))}
              </select>
            </label>
          </Block>

          <Block id="downloads-block" title={t("downloadTitle")} open>
            <label className="block space-y-1 text-sm">
              <span>{t("downloadGallery")}</span>
              <select
                form={FORM}
                name="downloadPolicy"
                defaultValue={gallery.downloadPolicy}
                className="h-9 w-full rounded-md border bg-transparent px-3"
              >
                {DOWNLOAD_POLICIES.map((p) => (
                  <option key={p} value={p}>
                    {t(`download.${p}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                form={FORM}
                type="checkbox"
                name="watermarkEnabled"
                defaultChecked={gallery.watermarkEnabled}
              />
              <span>{t("watermarkEnable")}</span>
            </label>
          </Block>

          {gallery.watermarkEnabled && (
            <Block
              id="watermark-title"
              className="max-w-md space-y-3"
              title={t("watermarkTitle")}
            >
              <WatermarkForm
                action={saveWatermarkAction}
                config={watermark}
                hasLogo={typeof account.branding.logoKey === "string"}
                galleryId={gallery.id}
              />
            </Block>
          )}

          <Block id="stats-title" className="space-y-3" title={t("statsTitle")}>
            <table className="text-sm" data-testid="gallery-stats">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="pr-6 font-normal" />
                  <th className="pr-6 font-normal">{t("stats7")}</th>
                  <th className="font-normal">{t("stats30")}</th>
                </tr>
              </thead>
              <tbody>
                {EVENT_TYPES.map((type) => (
                  <tr key={type}>
                    <th scope="row" className="pr-6 text-left font-normal">
                      {t(`statsType.${type}`)}
                    </th>
                    <td className="pr-6">{stats7[type]}</td>
                    <td>{stats30[type]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-muted-foreground">{t("statsPrivacy")}</p>
          </Block>

          <Block id="favorites-block" title={t("favoritesTitle")}>
            {favoriteLists.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("favoritesEmpty")}
              </p>
            ) : (
              <>
                <ul className="space-y-3 text-sm" data-testid="favorite-lists">
                  {favoriteLists.map((l) => (
                    <li key={l.id} className="rounded-lg border p-3">
                      <p className="font-medium">
                        {l.name}{" "}
                        <span className="font-normal text-muted-foreground">
                          · {l.email ?? t("favoritesGuest")} ·{" "}
                          {t("favoritesCount", {
                            count: l.photos.length + l.videos.length,
                          })}
                        </span>
                      </p>
                      {l.photos.length > 0 && (
                        <p>
                          {t("favoritesPhotos", {
                            numbers: l.photos.join(", "),
                          })}
                        </p>
                      )}
                      {l.videos.length > 0 && (
                        <p>
                          {t("favoritesVideos", {
                            numbers: l.videos.join(", "),
                          })}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  {t("favoritesHint")}
                </p>
                <Button asChild variant="outline">
                  <a href={`/api/galleries/${gallery.id}/favorites`} download>
                    {t("favoritesDownload")}
                  </a>
                </Button>
              </>
            )}
          </Block>
        </div>
        <div className="flex min-w-0 flex-col gap-8">
          <LivePreview
            logoUrl={logo ?? undefined}
            coverUrl={coverUrl}
            tiles={previewTiles(inGallery)}
            openHref={publicPath}
          />
          <GalleryMediaPanel
            galleryId={gallery.id}
            coverMediaId={gallery.coverMediaId}
            inGallery={inGallery.map((m) => ({
              id: m.id,
              type: m.type,
              ready: m.processingStatus === "ready",
            }))}
            addable={addable.map((m) => ({
              id: m.id,
              type: m.type,
              folderId: m.folderId,
            }))}
            folders={libraryFolders.map((f) => ({
              id: f.id,
              name: f.name,
              parentId: f.parentId,
            }))}
          />
        </div>
      </main>
    </EditorState>
  );
}

export default function GalleryPage({
  params,
  searchParams,
}: {
  params: Promise<{ galleryId: string }>;
  searchParams: Promise<{
    error?: string;
    saved?: string;
    sent?: string;
    failed?: string;
  }>;
}) {
  return (
    <Suspense>
      <GalleryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
