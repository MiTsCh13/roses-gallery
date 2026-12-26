"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  startTransition,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";

import {
  createListAction,
  deleteListAction,
  emailLinkAction,
  sendListAction,
  toggleFavoriteAction,
  type FavoritesResult,
} from "@/app/g/[slug]/favorites-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FavoritesState } from "@/lib/favorites";

/** Where favorites are kept: the server, or only this page (demo gallery). */
export type FavoritesBackend = {
  toggle: (mediaId: string, listId: string | null) => Promise<FavoritesResult>;
  create: (name: string) => Promise<FavoritesResult>;
  remove: (listId: string) => Promise<FavoritesResult>;
  send: (listId: string) => Promise<FavoritesResult>;
  /** Absent: the magic-link form is hidden. */
  emailLink?: (email: string) => Promise<FavoritesResult>;
};

const serverBackend = (slug: string): FavoritesBackend => ({
  toggle: (mediaId, listId) => toggleFavoriteAction(slug, mediaId, listId),
  create: (name) => createListAction(slug, name),
  remove: (listId) => deleteListAction(slug, listId),
  send: (listId) => sendListAction(slug, listId),
  emailLink: (email) => emailLinkAction(slug, email),
});

type Ctx = {
  state: FavoritesState;
  activeListId: string | null;
  setActive: (id: string) => void;
  isFavorite: (mediaId: string) => boolean;
  toggle: (mediaId: string) => void;
  run: (fn: () => Promise<FavoritesResult>) => void;
  pending: boolean;
  message: string | null;
  /** Null in the demo gallery, which has no server side. */
  slug: string | null;
  backend: FavoritesBackend;
  /** Grid shows only the favorites of the active list. */
  onlyFavorites: boolean;
  setOnlyFavorites: (on: boolean) => void;
  /** List chosen for the ZIP download (D-170); null = whole gallery. */
  zipListId: string | null;
  setZipListId: (id: string | null) => void;
  /** Chooses a list and starts its ZIP download right away. */
  requestZip: (listId: string) => void;
  /** The ZIP section hands over its start function; returns the cleanup. */
  registerZipStart: (start: (listId: string) => void) => () => void;
};

const FavoritesContext = createContext<Ctx | null>(null);

/** Null outside a public gallery (e.g. the editor preview). */
export function useFavorites() {
  return useContext(FavoritesContext);
}

export function FavoritesProvider({
  slug,
  initial,
  localBackend,
  children,
}: {
  slug: string | null;
  initial: FavoritesState;
  /** Required without a slug. */
  localBackend?: FavoritesBackend;
  children: ReactNode;
}) {
  const backend = useMemo(() => {
    if (localBackend) return localBackend;
    if (slug === null) throw new Error("FavoritesProvider needs a backend");
    return serverBackend(slug);
  }, [localBackend, slug]);
  const [state, setState] = useState(initial);
  const [active, setActiveId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [zipChoice, setZipListId] = useState<string | null>(null);
  const zipStarter = useRef<((listId: string) => void) | null>(null);
  const [pending, start] = useTransition();
  // a deleted list falls back to the whole gallery
  const zipListId = state.lists.some((l) => l.id === zipChoice)
    ? zipChoice
    : null;

  // the chosen list, else the first one
  const activeListId =
    state.lists.find((l) => l.id === active)?.id ?? state.lists[0]?.id ?? null;

  const run = useCallback((fn: () => Promise<FavoritesResult>) => {
    start(async () => {
      const result = await fn();
      // Updates after an `await` are no longer part of the transition: wrap
      // them again so they commit together with `pending` → false. Otherwise
      // the new lists can render while the buttons are still disabled.
      startTransition(() => {
        // a failed call must not wipe the lists the visitor already sees
        if (
          !result.code ||
          result.code === "sent" ||
          result.code === "link_sent"
        )
          setState(result.state);
        else if (result.state.lists.length) setState(result.state);
        setMessage(result.code ?? null);
      });
    });
  }, []);

  const toggle = useCallback(
    (mediaId: string) => run(() => backend.toggle(mediaId, activeListId)),
    [run, backend, activeListId],
  );

  const value = useMemo<Ctx>(() => {
    const list = state.lists.find((l) => l.id === activeListId);
    const ids = new Set(list?.mediaIds ?? []);
    return {
      state,
      activeListId,
      setActive: setActiveId,
      isFavorite: (id) => ids.has(id),
      toggle,
      run,
      pending,
      message,
      slug,
      backend,
      onlyFavorites,
      setOnlyFavorites,
      zipListId,
      setZipListId,
      requestZip: (listId) => {
        setZipListId(listId);
        zipStarter.current?.(listId);
      },
      registerZipStart: (start) => {
        zipStarter.current = start;
        return () => {
          if (zipStarter.current === start) zipStarter.current = null;
        };
      },
    };
  }, [
    state,
    activeListId,
    toggle,
    run,
    pending,
    message,
    slug,
    backend,
    onlyFavorites,
    zipListId,
  ]);

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function FavoriteButton(props: { mediaId: string; className?: string }) {
  // outside a public gallery (editor preview) there is nothing to favorite
  return useFavorites() ? <FavoriteButtonInner {...props} /> : null;
}

function FavoriteButtonInner({
  mediaId,
  className = "",
}: {
  mediaId: string;
  className?: string;
}) {
  const fav = useFavorites()!;
  const t = useTranslations("PublicGallery");
  const on = fav.isFavorite(mediaId);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        fav.toggle(mediaId);
      }}
      aria-pressed={on}
      aria-label={on ? t("favoriteRemove") : t("favoriteAdd")}
      data-testid="favorite-button"
      className={`rounded-full bg-black/50 px-3 py-2 text-xl leading-none text-white hover:bg-black/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${className}`}
    >
      {on ? "♥" : "♡"}
    </button>
  );
}

/** Toggle above the grid: show only the favorites. Absent outside a public gallery. */
export function FavoritesFilter() {
  return useFavorites() ? <FavoritesFilterInner /> : null;
}

/** Hint when the filter is on and nothing matches. */
export function FavoritesFilterEmpty() {
  return useFavorites()?.onlyFavorites ? <FavoritesFilterEmptyInner /> : null;
}

function FavoritesFilterEmptyInner() {
  const t = useTranslations("PublicGallery");
  return (
    <p className="py-10 text-center text-sm" role="status">
      {t("favoritesFilterEmpty")}
    </p>
  );
}

function FavoritesFilterInner() {
  const fav = useFavorites()!;
  const t = useTranslations("PublicGallery");
  return (
    <div className="mb-4 flex justify-end">
      <button
        type="button"
        aria-pressed={fav.onlyFavorites}
        data-testid="favorites-filter"
        onClick={() => fav.setOnlyFavorites(!fav.onlyFavorites)}
        className="rounded-full border px-4 py-1.5 text-sm"
        style={{
          borderColor: "var(--g-accent)",
          background: fav.onlyFavorites ? "var(--g-accent)" : "transparent",
          color: fav.onlyFavorites ? "var(--g-bg)" : "var(--g-text)",
        }}
      >
        {fav.onlyFavorites ? "♥" : "♡"} {t("favoritesFilter")}
      </button>
    </div>
  );
}

/** Lists, export to the photographer and the magic-link form. */
export function FavoritesPanel({
  canDownload = false,
}: {
  /** Downloads are allowed: offer „Als ZIP herunterladen“ per list. */
  canDownload?: boolean;
}) {
  return useFavorites() ? (
    <FavoritesPanelInner canDownload={canDownload} />
  ) : null;
}

function FavoritesPanelInner({ canDownload }: { canDownload: boolean }) {
  const fav = useFavorites()!;
  const t = useTranslations("PublicGallery");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const { state, activeListId } = fav;
  const { emailLink } = fav.backend;
  const active = state.lists.find((l) => l.id === activeListId);

  return (
    <section
      aria-labelledby="favorites-title"
      className="mx-auto w-full max-w-xl space-y-4 px-6 py-10"
    >
      <h2 id="favorites-title" className="text-lg font-semibold">
        {t("favoritesTitle")}
      </h2>
      {fav.message && (
        <p
          role={
            ["sent", "link_sent", "demo_sent"].includes(fav.message)
              ? "status"
              : "alert"
          }
          className="text-sm"
        >
          {t.has(`favoritesMessage.${fav.message}`)
            ? t(`favoritesMessage.${fav.message}`)
            : t("favoritesMessage.invalid")}
        </p>
      )}
      {state.lists.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("favoritesEmpty")}</p>
      ) : (
        <ul className="space-y-2">
          {state.lists.map((l) => (
            <li key={l.id} className="flex items-center gap-2 text-sm">
              <label className="flex flex-1 items-center gap-2">
                <input
                  type="radio"
                  name="favorite-list"
                  checked={l.id === activeListId}
                  onChange={() => fav.setActive(l.id)}
                />
                <span>
                  {l.name} ({l.mediaIds.length})
                </span>
              </label>
              {canDownload && l.mediaIds.length > 0 && (
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => {
                    fav.requestZip(l.id);
                    // progress and errors show in the ZIP section
                    document
                      .getElementById("zip-download")
                      ?.scrollIntoView?.({ behavior: "smooth" });
                  }}
                >
                  {t("favoritesDownload")}
                </button>
              )}
              <button
                type="button"
                className="text-xs underline"
                onClick={() => fav.run(() => fav.backend.remove(l.id))}
              >
                {t("favoritesDelete")}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const value = name;
          setName("");
          fav.run(() => fav.backend.create(value));
        }}
      >
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("favoritesNewList")}
          aria-label={t("favoritesNewList")}
          maxLength={60}
          required
        />
        <Button type="submit" variant="outline" disabled={fav.pending}>
          {t("favoritesCreate")}
        </Button>
      </form>
      {active && active.mediaIds.length > 0 && (
        <Button
          type="button"
          disabled={fav.pending}
          onClick={() => fav.run(() => fav.backend.send(active.id))}
        >
          {t("favoritesSend")}
        </Button>
      )}
      {emailLink && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            fav.run(() => emailLink(email));
          }}
        >
          <p className="text-sm text-muted-foreground">
            {state.hasEmail ? t("favoritesLinkSent") : t("favoritesLinkIntro")}
          </p>
          <div className="flex gap-2">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label={t("favoritesEmail")}
              placeholder={t("favoritesEmail")}
              maxLength={254}
              required
            />
            <Button type="submit" variant="outline" disabled={fav.pending}>
              {t("favoritesLinkSubmit")}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
