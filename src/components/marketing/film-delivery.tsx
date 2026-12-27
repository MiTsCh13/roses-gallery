import Link from "next/link";
import { useTranslations } from "next-intl";

import { filmBytes, formatDecimalBytes } from "@/lib/storage-calculator";

const MINUTES = [5, 10, 30, 60];
const BITRATES = [20, 50, 100];

type TextBlock = { title: string; text: string };

/** „Hochzeitsvideo online übergeben“ auf der Videograf:innen-Seite. */
export function FilmDelivery() {
  const t = useTranslations("Audience.videographers.delivery");
  const heading =
    "text-center font-display text-3xl font-semibold tracking-tight";
  return (
    <>
      <section
        aria-labelledby="uebergabe-titel"
        className="bg-accent/40 px-4 py-16 sm:px-6"
      >
        <div className="mx-auto max-w-6xl">
          <h2 id="uebergabe-titel" className={heading}>
            {t("stepsTitle")}
          </h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(t.raw("steps") as TextBlock[]).map((step, i) => (
              <li key={step.title} className="flex flex-col items-start gap-3">
                <span
                  aria-hidden
                  className="flex size-10 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground"
                >
                  {i + 1}
                </span>
                <h3 className="font-display text-lg font-semibold">
                  {step.title}
                </h3>
                <p className="text-sm text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="dateigroesse-titel"
        className="mx-auto w-full max-w-3xl px-4 pt-16 sm:px-6"
      >
        <h2 id="dateigroesse-titel" className={heading}>
          {t("sizeTitle")}
        </h2>
        <p className="mt-4 text-center text-muted-foreground">
          {t("sizeText")}
        </p>
        <table className="mt-8 w-full rounded-2xl border bg-card text-sm">
          <thead>
            <tr className="border-b text-left">
              <th scope="col" className="p-3">
                {t("length")}
              </th>
              {BITRATES.map((rate) => (
                <th key={rate} scope="col" className="p-3">
                  {t("bitrate", { rate })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MINUTES.map((minutes) => (
              <tr key={minutes} className="border-b last:border-0">
                <th scope="row" className="p-3 text-left font-medium">
                  {t("minutes", { minutes })}
                </th>
                {BITRATES.map((rate) => (
                  <td key={rate} className="p-3">
                    {formatDecimalBytes(filmBytes(minutes, rate))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-center text-sm">
          <Link
            href="/rechner/speicherplatz"
            className="text-primary underline"
          >
            {t("calculatorLink")}
          </Link>
        </p>
      </section>

      <section
        aria-labelledby="ansehen-titel"
        className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6"
      >
        <h2 id="ansehen-titel" className={heading}>
          {t("watchTitle")}
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {(t.raw("watch") as TextBlock[]).map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border bg-card p-6 shadow-xs"
            >
              <h3 className="font-display text-lg font-semibold">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
