"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { requestZipAction, startZipAction } from "@/app/g/[slug]/actions";
import { useFavorites } from "@/components/gallery/favorites";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const POLL_MS = 2000;
const MAX_POLLS = 300; // ~10 minutes

type Phase = "idle" | "building" | "failed";

/**
 * ZIP of the whole gallery or of one favorite list (D-170): direct download
 * in the browser, or the link by mail. Large selections come in several parts.
 */
export function ZipDownload({
  slug,
  sizes,
  result,
}: {
  slug: string;
  /** Sizes the download policy permits; the first one is preselected. */
  sizes: ("original" | "web")[];
  /** Outcome code of the mail form (redirect query). */
  result?: string;
}) {
  const t = useTranslations("PublicGallery");
  const [size, setSize] = useState(sizes[0]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  /** Links of a finished archive with several parts. */
  const [partLinks, setPartLinks] = useState<string[]>([]);
  const fav = useFavorites();
  const lists = (fav?.state.lists ?? []).filter((l) => l.mediaIds.length > 0);
  const listId = fav?.zipListId ?? null;
  const cancelled = useRef(false);
  useEffect(
    () => () => {
      cancelled.current = true;
    },
    [],
  );

  /** Guards against a second start while one is building. */
  const running = useRef(false);
  const start = async (chosenList: string | null = listId) => {
    if (running.current) return;
    running.current = true;
    try {
      await build(chosenList);
    } finally {
      running.current = false;
    }
  };

  const build = async (chosenList: string | null) => {
    setPhase("building");
    setError(null);
    setPartLinks([]);
    const started = await startZipAction(slug, size, chosenList ?? undefined);
    if (!started.ok) {
      setPhase("idle");
      setError(started.reason);
      return;
    }
    const base = `/api/g/${encodeURIComponent(slug)}/zip/${started.exportId}`;
    for (let i = 0; i < MAX_POLLS && !cancelled.current; i++) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      try {
        const res = await fetch(`${base}/status`, { cache: "no-store" });
        const { status, parts } = (await res.json()) as {
          status: string;
          parts: number;
        };
        if (status === "ready") {
          setPhase("idle");
          if (parts > 1) {
            // browsers block several automatic downloads: one link per part
            setPartLinks(
              Array.from({ length: parts }, (_, i) => `${base}?part=${i + 1}`),
            );
            return;
          }
          // the route answers with a redirect to the signed file
          const a = document.createElement("a");
          a.href = base;
          a.click();
          return;
        }
        if (status === "failed" || status === "gone") break;
      } catch {
        // transient network error: keep polling
      }
    }
    if (!cancelled.current) setPhase("failed");
  };

  // „Als ZIP herunterladen“ in the favorites panel starts the download here,
  // with the list passed along (its state update is not rendered yet).
  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
  });
  const register = fav?.registerZipStart;
  useEffect(() => register?.((id) => void startRef.current(id)), [register]);

  const code = error ?? (phase === "failed" ? "failed" : result);
  const message = code
    ? t.has(`zipResult.${code}`)
      ? t(`zipResult.${code}`)
      : t("zipResult.invalid")
    : null;

  return (
    <section
      id="zip-download"
      className="mx-auto w-full max-w-xl scroll-mt-6 space-y-3 px-6 py-10"
    >
      <h2 className="text-lg font-semibold">{t("zipTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("zipIntro")}</p>
      {lists.length > 0 && fav && (
        <fieldset className="space-y-1 text-sm" data-testid="zip-scope">
          <legend className="mb-1">{t("zipScope")}</legend>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="zip-scope"
              checked={listId === null}
              onChange={() => fav.setZipListId(null)}
            />
            {t("zipScopeAll")}
          </label>
          {lists.map((l) => (
            <label key={l.id} className="flex items-center gap-2">
              <input
                type="radio"
                name="zip-scope"
                checked={listId === l.id}
                onChange={() => fav.setZipListId(l.id)}
              />
              {t("zipScopeList", { name: l.name, count: l.mediaIds.length })}
            </label>
          ))}
        </fieldset>
      )}
      {message && (
        <p
          role={code === "sent" ? "status" : "alert"}
          className={code === "sent" ? "text-sm" : "text-sm text-destructive"}
        >
          {message}
        </p>
      )}
      <label className="block space-y-1 text-sm">
        <span>{t("zipSize")}</span>
        <select
          name="size"
          value={size}
          onChange={(e) => setSize(e.target.value as "original" | "web")}
          className="h-9 w-full rounded-md border bg-background px-2"
        >
          {sizes.includes("original") && (
            <option value="original">{t("zipOriginal")}</option>
          )}
          {sizes.includes("web") && <option value="web">{t("zipWeb")}</option>}
        </select>
      </label>
      <Button
        type="button"
        onClick={() => void start()}
        disabled={phase === "building"}
        data-testid="zip-direct"
      >
        {phase === "building" ? t("zipBuilding") : t("zipDirect")}
      </Button>
      {partLinks.length > 0 && (
        <div
          role="status"
          className="space-y-2 text-sm"
          data-testid="zip-parts"
        >
          <p>{t("zipParts", { count: partLinks.length })}</p>
          <ul className="flex flex-wrap gap-2">
            {partLinks.map((href, i) => (
              <li key={href}>
                <Button asChild variant="outline" size="sm">
                  <a href={href}>
                    {t("zipPart", { n: i + 1, count: partLinks.length })}
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <details className="pt-2 text-sm">
        <summary className="cursor-pointer">{t("zipByMail")}</summary>
        <form action={requestZipAction} className="mt-3 space-y-3">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="size" value={size} />
          <input type="hidden" name="listId" value={listId ?? ""} />
          <label className="block space-y-1">
            <span>{t("zipEmail")}</span>
            <Input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
            />
          </label>
          <Button type="submit" variant="outline">
            {t("zipSubmit")}
          </Button>
        </form>
      </details>
    </section>
  );
}
