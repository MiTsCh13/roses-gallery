// Produkt-Screenshots der Website (D-165). Sobald ein echtes Bild unter
// `public/screenshots/` liegt: `ready: true` setzen und Maße anpassen.
// Alt-Texte und Bildunterschriften: `Screenshots.*` in messages/de.json.

export type Screenshot = {
  src: `/screenshots/${string}.webp`;
  width: number;
  height: number;
  /** false = Platzhalter; wird in Produktion nie angezeigt. */
  ready: boolean;
};

export const SCREENSHOTS = {
  galleryDesktop: {
    src: "/screenshots/hochzeitsgalerie-laptop.webp",
    width: 1600,
    height: 1000,
    ready: false,
  },
  galleryMobile: {
    src: "/screenshots/hochzeitsgalerie-smartphone.webp",
    width: 780,
    height: 1600,
    ready: false,
  },
  favorites: {
    src: "/screenshots/hochzeitsfotos-favoriten-auswahl.webp",
    width: 1600,
    height: 1000,
    ready: false,
  },
  editor: {
    src: "/screenshots/hochzeitsgalerie-editor.webp",
    width: 1600,
    height: 1000,
    ready: false,
  },
  videoPlayer: {
    src: "/screenshots/hochzeitsfilm-player.webp",
    width: 1600,
    height: 1000,
    ready: false,
  },
} satisfies Record<string, Screenshot>;

export type ScreenshotKey = keyof typeof SCREENSHOTS;

/** Fertige Screenshots; Platzhalter nur außerhalb der Produktion. */
export function visibleScreenshots(
  keys: readonly ScreenshotKey[],
  env: string | undefined = process.env.NODE_ENV,
  all: Record<ScreenshotKey, Screenshot> = SCREENSHOTS,
): ScreenshotKey[] {
  return keys.filter((key) => all[key].ready || env !== "production");
}
