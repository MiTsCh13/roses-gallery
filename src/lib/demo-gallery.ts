// Öffentliche Demo-Galerie unter /demo (D-172). Nur Material mit Rechten und
// Einverständnis der abgebildeten Personen.
//
// Echtes Material einsetzen: Dateien in `public/demo/` ersetzen (Fotos höchstens
// 2400 px breit), Maße hier anpassen, Alt-Texte in messages/de.json (`Demo`)
// prüfen, dann DEMO_READY auf true setzen. Erst damit wird die Seite
// indexierbar, steht in der Sitemap und ist auf der Startseite verlinkt.
import type { FavoritesState } from "@/lib/favorites";

export const DEMO_PATH = "/demo";
export const DEMO_READY: boolean = false;

export const DEMO_PHOTOS = [
  { src: "/demo/hochzeit-01.webp", width: 1200, height: 800 },
  { src: "/demo/hochzeit-02.webp", width: 800, height: 1200 },
  { src: "/demo/hochzeit-03.webp", width: 1200, height: 800 },
  { src: "/demo/hochzeit-04.webp", width: 1200, height: 900 },
  { src: "/demo/hochzeit-05.webp", width: 800, height: 1200 },
  { src: "/demo/hochzeit-06.webp", width: 1200, height: 800 },
  { src: "/demo/hochzeit-07.webp", width: 1000, height: 1000 },
  { src: "/demo/hochzeit-08.webp", width: 1200, height: 800 },
  { src: "/demo/hochzeit-09.webp", width: 800, height: 1200 },
  { src: "/demo/hochzeit-10.webp", width: 1200, height: 800 },
] as const;

export const DEMO_VIDEO = {
  src: "/demo/hochzeitsfilm.webm",
  poster: "/demo/hochzeitsfilm-vorschau.webp",
  width: 1280,
  height: 720,
  durationS: 4,
} as const;

type Result = { state: FavoritesState; code?: string };

/**
 * Favoriten der Demo: nur im Speicher dieser Seite, nichts geht an den Server
 * und nichts wird gespeichert. Gleiche Bedienung wie in echten Galerien.
 */
export function createDemoFavorites(defaultListName: string) {
  let state: FavoritesState = { lists: [], hasEmail: false };
  let nextId = 1;
  const set = (lists: FavoritesState["lists"]): Result => {
    state = { ...state, lists };
    return { state };
  };
  const add = (name: string, mediaIds: string[] = []) =>
    set([...state.lists, { id: `demo-${nextId++}`, name, mediaIds }]);
  return {
    toggle: async (mediaId: string, listId: string | null) => {
      const target = state.lists.find((l) => l.id === listId) ?? state.lists[0];
      if (!target) return add(defaultListName, [mediaId]);
      return set(
        state.lists.map((l) =>
          l !== target
            ? l
            : {
                ...l,
                mediaIds: l.mediaIds.includes(mediaId)
                  ? l.mediaIds.filter((id) => id !== mediaId)
                  : [...l.mediaIds, mediaId],
              },
        ),
      );
    },
    create: async (name: string): Promise<Result> =>
      name.trim() ? add(name.trim().slice(0, 60)) : { state, code: "invalid" },
    remove: async (listId: string) =>
      set(state.lists.filter((l) => l.id !== listId)),
    send: async (): Promise<Result> => ({
      state,
      code: "demo_sent",
    }),
  };
}
