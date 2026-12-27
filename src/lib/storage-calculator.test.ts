import { describe, expect, it } from "vitest";

import {
  calculateStorage,
  clampField,
  filmBytes,
  formatDecimalBytes,
  INITIAL_INPUT,
} from "@/lib/storage-calculator";
import { PLANS } from "@/lib/plans";

const only = (perWeddingMb: number, weddings: number) =>
  calculateStorage({
    weddings,
    photos: perWeddingMb,
    photoMb: 1,
    filmMinutes: 0,
    bitrateMbit: 0,
  });

describe("calculateStorage", () => {
  it("adds photos and film for the start values", () => {
    const r = calculateStorage(INITIAL_INPUT);
    expect(r.photoBytes).toBe(7.2e9);
    expect(r.filmBytes).toBe(3.75e9);
    expect(r.perWedding).toBe(10.95e9);
    expect(r.perYear).toBe(273.75e9);
    // just above Bloom: 250 GB × 1,024³ ≈ 268.4 billion bytes
    expect(r.plan.id).toBe("bouquet");
    expect(r.tight).toBe(false);
    expect(r.weddingsInBeta).toBe(0);
  });

  it("compares with the plan limits in bytes", () => {
    const gb = PLANS.bloom.storageBytes / 1e6;
    const at = (mb: number) =>
      calculateStorage({
        ...INITIAL_INPUT,
        weddings: 1,
        photos: 1,
        photoMb: mb,
        filmMinutes: 0,
      });
    expect(at(gb).plan.id).toBe("bloom");
    expect(at(gb).tight).toBe(true);
    expect(at(gb + 1).plan.id).toBe("bouquet");
  });

  it("respects the gallery limit of the free plan", () => {
    expect(only(100, 3).plan.id).toBe("free");
    expect(only(100, 4).plan.id).toBe("bud");
  });

  it("falls back to Enterprise when no bookable plan is large enough", () => {
    const r = only(10_000, 500);
    expect(r.plan.id).toBe("enterprise");
    expect(r.tight).toBe(false);
  });

  it("counts weddings that fit into the beta storage", () => {
    expect(only(1_000, 10).weddingsInBeta).toBe(5);
    expect(only(0, 10).weddingsInBeta).toBe(10);
  });
});

describe("helpers", () => {
  it("computes the film size from length and bitrate", () => {
    expect(filmBytes(60, 50)).toBe(22.5e9);
  });

  it("clamps and parses input", () => {
    expect(clampField("photoMb", "12,5")).toBe(12.5);
    expect(clampField("weddings", "0")).toBe(1);
    expect(clampField("weddings", "9999")).toBe(500);
    expect(clampField("photos", "10.4")).toBe(10);
    expect(clampField("photos", "abc")).toBe(0);
    expect(clampField("photos", "")).toBe(0);
  });

  it("formats decimal units", () => {
    expect(formatDecimalBytes(10.95e9)).toBe("10,95 GB");
    expect(formatDecimalBytes(2e12)).toBe("2 TB");
    expect(formatDecimalBytes(5e8)).toBe("500 MB");
  });
});
