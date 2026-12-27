"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";
import { formatBytes, formatEuro } from "@/lib/format";
import { BETA_PLAN } from "@/lib/plans";
import {
  CALCULATOR_FIELD_IDS,
  CALCULATOR_FIELDS,
  calculateStorage,
  clampField,
  formatDecimalBytes,
  INITIAL_INPUT,
  type CalculatorField,
  type CalculatorInput,
} from "@/lib/storage-calculator";

const number = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });

export function StorageCalculator({ beta }: { beta: boolean }) {
  const t = useTranslations("Calculator");
  // Text im Feld bleibt beim Tippen stehen, gerechnet wird mit gültigen Werten
  const [text, setText] = useState(
    () =>
      Object.fromEntries(
        CALCULATOR_FIELD_IDS.map((id) => [id, String(INITIAL_INPUT[id])]),
      ) as Record<CalculatorField, string>,
  );
  const input = Object.fromEntries(
    CALCULATOR_FIELD_IDS.map((id) => [id, clampField(id, text[id])]),
  ) as CalculatorInput;
  const r = calculateStorage(input);
  const size = formatDecimalBytes;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <fieldset className="space-y-4 rounded-2xl border bg-card p-6 shadow-xs">
        <legend className="sr-only">{t("inputsTitle")}</legend>
        <p className="text-sm text-muted-foreground">{t("exampleHint")}</p>
        {CALCULATOR_FIELD_IDS.map((id) => {
          const { min, max, step } = CALCULATOR_FIELDS[id];
          return (
            <label key={id} className="block space-y-1 text-sm">
              <span className="font-medium">{t(`fields.${id}`)}</span>
              <Input
                type="number"
                inputMode="decimal"
                min={min}
                max={max}
                step={step}
                value={text[id]}
                onChange={(e) =>
                  setText((prev) => ({ ...prev, [id]: e.target.value }))
                }
                onBlur={() =>
                  setText((prev) => ({ ...prev, [id]: String(input[id]) }))
                }
              />
            </label>
          );
        })}
      </fieldset>

      <section
        aria-labelledby="ergebnis-titel"
        className="rounded-2xl border bg-accent/40 p-6"
      >
        <h2 id="ergebnis-titel" className="font-display text-xl font-semibold">
          {t("resultTitle")}
        </h2>
        <div aria-live="polite">
          <p
            data-testid="per-year"
            className="mt-3 font-display text-4xl font-semibold text-primary"
          >
            {size(r.perYear)}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("perYear", { size: size(r.perWedding) })}
          </p>
          <p data-testid="calculator-plan" className="mt-4 font-medium">
            {r.plan.id === "enterprise"
              ? t("planEnterprise")
              : r.plan.priceMonthlyCents === null
                ? t("planFree", {
                    plan: r.plan.name,
                    storage: formatBytes(r.plan.storageBytes),
                  })
                : t("plan", {
                    plan: r.plan.name,
                    storage: formatBytes(r.plan.storageBytes),
                    price: formatEuro(r.plan.priceMonthlyCents),
                  })}
          </p>
          {r.tight && <p className="mt-1 text-sm">{t("tight")}</p>}
          {beta && (
            <p className="mt-3 text-sm">
              {t("beta", { storage: formatBytes(BETA_PLAN.storageBytes) })}{" "}
              {r.weddingsInBeta > 0
                ? t("betaFits", { count: r.weddingsInBeta })
                : t("betaTooSmall")}
            </p>
          )}
        </div>
        <h3 className="mt-6 font-semibold">{t("wayTitle")}</h3>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
          <li>
            {t("wayPhotos", {
              photos: number.format(input.photos),
              mb: number.format(input.photoMb),
              result: size(r.photoBytes),
            })}
          </li>
          <li>
            {t("wayFilm", {
              minutes: number.format(input.filmMinutes),
              bitrate: number.format(input.bitrateMbit),
              result: size(r.filmBytes),
            })}
          </li>
          <li>
            {t("wayTotal", {
              one: size(r.perWedding),
              weddings: number.format(input.weddings),
              result: size(r.perYear),
            })}
          </li>
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">{t("webHint")}</p>
      </section>
    </div>
  );
}
