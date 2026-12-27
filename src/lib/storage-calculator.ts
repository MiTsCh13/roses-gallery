// Speicherplatz-Rechner der Website (/rechner/speicherplatz). Rein, damit
// Rechenweg und Planempfehlung testbar sind. Dateigrößen und Bitraten sind
// dezimal (1 MB = 1.000.000 Byte), die Pläne aus lib/plans.ts rechnen mit
// 1 GB = 1.024³ Byte – verglichen wird deshalb immer in Byte.
import { BETA_PLAN, PLANS, PURCHASABLE_PLAN_IDS, type Plan } from "@/lib/plans";

export const CALCULATOR_FIELDS = {
  weddings: { min: 1, max: 500, step: 1, initial: 25 },
  photos: { min: 0, max: 10_000, step: 1, initial: 600 },
  photoMb: { min: 0, max: 100, step: 0.5, initial: 12 },
  filmMinutes: { min: 0, max: 600, step: 1, initial: 10 },
  bitrateMbit: { min: 0, max: 400, step: 1, initial: 50 },
} as const;

export type CalculatorField = keyof typeof CALCULATOR_FIELDS;
export type CalculatorInput = Record<CalculatorField, number>;

export const CALCULATOR_FIELD_IDS = Object.keys(
  CALCULATOR_FIELDS,
) as CalculatorField[];

export const INITIAL_INPUT = Object.fromEntries(
  CALCULATOR_FIELD_IDS.map((id) => [id, CALCULATOR_FIELDS[id].initial]),
) as CalculatorInput;

/** Eingabe in den erlaubten Bereich holen; Unlesbares wird zum Minimum. */
export function clampField(field: CalculatorField, raw: string | number) {
  const { min, max, step } = CALCULATOR_FIELDS[field];
  const value =
    typeof raw === "number" ? raw : Number(raw.trim().replace(",", "."));
  if (!Number.isFinite(value)) return min;
  const clamped = Math.min(Math.max(value, min), max);
  return step === 1 ? Math.round(clamped) : clamped;
}

/** Filmlänge × Bitrate; Mbit/s ÷ 8 = MB/s. */
export function filmBytes(minutes: number, bitrateMbit: number): number {
  return (minutes * 60 * bitrateMbit * 1_000_000) / 8;
}

/** Ab dieser Auslastung gilt ein Plan als knapp (Web-Fassungen, Reserve). */
const TIGHT = 0.9;

export type StorageResult = {
  photoBytes: number;
  filmBytes: number;
  perWedding: number;
  perYear: number;
  /** Kleinster passender Plan; Enterprise, wenn kein buchbarer reicht. */
  plan: Plan;
  tight: boolean;
  /** So viele Hochzeiten passen in den Beta-Speicher. */
  weddingsInBeta: number;
};

export function calculateStorage(input: CalculatorInput): StorageResult {
  const photoBytes = input.photos * input.photoMb * 1_000_000;
  const film = filmBytes(input.filmMinutes, input.bitrateMbit);
  const perWedding = photoBytes + film;
  const perYear = perWedding * input.weddings;
  const plan =
    [PLANS.free, ...PURCHASABLE_PLAN_IDS.map((id) => PLANS[id])].find(
      (p) =>
        perYear <= p.storageBytes &&
        (p.maxGalleries === null || input.weddings <= p.maxGalleries),
    ) ?? PLANS.enterprise;
  return {
    photoBytes,
    filmBytes: film,
    perWedding,
    perYear,
    plan,
    tight: plan.id !== "enterprise" && perYear > plan.storageBytes * TIGHT,
    weddingsInBeta:
      perWedding > 0
        ? Math.floor(BETA_PLAN.storageBytes / perWedding)
        : input.weddings,
  };
}

/** Dezimale Anzeige wie bei Kameras und Festplatten: `10,95 GB`. */
export function formatDecimalBytes(bytes: number): string {
  const [value, unit] =
    bytes >= 1e12
      ? [bytes / 1e12, "TB"]
      : bytes >= 1e9
        ? [bytes / 1e9, "GB"]
        : [bytes / 1e6, "MB"];
  return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value)} ${unit}`;
}
