// Vergleichsseiten (/vergleich/…): Quellen und Prüfdatum der Angaben zu anderen
// Anbietern. Texte stehen unter `Comparison` in messages/de.json, Belege in
// docs/SEO-PHASE3.md. Bei jeder Änderung der Texte die Quellen neu prüfen und
// CHECKED_ON setzen; was sich nicht belegen lässt, bleibt weg.
export const CHECKED_ON = "2026-12-27";

export const COMPARISON_ROWS = [
  "price",
  "storage",
  "video",
  "tv",
  "language",
  "shop",
  "extras",
  "location",
] as const;

export type ComparisonRow = (typeof COMPARISON_ROWS)[number];

const PIXIESET_PRICING = "https://pixieset.com/pricing/";
const PICTIME_PRICING =
  "https://www.pic-time.com/pricing/client-delivery-suite";
const PICTIME_VIDEO = "https://www.pic-time.com/features/videographers";

export const COMPARISONS = {
  pixieset: {
    name: "Pixieset",
    path: "/vergleich/pixieset-alternative",
    // „tv“ fehlt: auf den offiziellen Seiten nicht belegt.
    sources: {
      price: [PIXIESET_PRICING],
      storage: [PIXIESET_PRICING],
      video: [PIXIESET_PRICING],
      language: ["https://pixieset.com/client-gallery/"],
      shop: [PIXIESET_PRICING],
      extras: [PIXIESET_PRICING],
      location: ["https://pixieset.com/privacy/"],
    },
  },
  picTime: {
    name: "Pic-Time",
    path: "/vergleich/pic-time-alternative",
    sources: {
      price: [PICTIME_PRICING, PICTIME_VIDEO],
      storage: [PICTIME_PRICING, PICTIME_VIDEO],
      video: [
        PICTIME_PRICING,
        "https://www.pic-time.com/features/video-delivery",
      ],
      tv: [PICTIME_VIDEO],
      language: [
        "https://help.pic-time.com/en/articles/14472520-what-features-are-temporarily-unavailable-in-pic-time-2-0",
      ],
      shop: [PICTIME_PRICING],
      extras: [PICTIME_PRICING],
      location: ["https://www.pic-time.com/legal/privacy-policy"],
    },
  },
} satisfies Record<
  string,
  {
    name: string;
    path: string;
    sources: Partial<Record<ComparisonRow, string[]>>;
  }
>;

export type ComparisonId = keyof typeof COMPARISONS;
