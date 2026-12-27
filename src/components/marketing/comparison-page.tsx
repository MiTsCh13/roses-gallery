import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import {
  CHECKED_ON,
  COMPARISON_ROWS,
  COMPARISONS,
  type ComparisonId,
  type ComparisonRow,
} from "@/lib/comparisons";
import { DEMO_PATH, DEMO_READY } from "@/lib/demo-gallery";
import { formatBytes, formatPostDate } from "@/lib/format";
import { BETA_PLAN, isBetaMode, PLANS } from "@/lib/plans";
import { pricingPlans } from "@/lib/pricing";
import { filmBytes, formatDecimalBytes } from "@/lib/storage-calculator";

type TextBlock = { title: string; text: string };

export async function comparisonMetadata(id: ComparisonId): Promise<Metadata> {
  const t = await getTranslations(`Comparison.${id}`);
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: { canonical: COMPARISONS[id].path },
  };
}

function Reasons({
  id,
  title,
  items,
}: {
  id: string;
  title: string;
  items: TextBlock[];
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-2xl border bg-card p-6 shadow-xs"
    >
      <h2 id={id} className="font-display text-2xl font-semibold">
        {title}
      </h2>
      <ul className="mt-4 space-y-4">
        {items.map((item) => (
          <li key={item.title}>
            <h3 className="font-semibold">{item.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function ComparisonPage({ id }: { id: ComparisonId }) {
  const [t, tc, tBeta, tHome] = await Promise.all([
    getTranslations(`Comparison.${id}`),
    getTranslations("Comparison"),
    getTranslations("Beta"),
    getTranslations("HomePage"),
  ]);
  const { name, sources } = COMPARISONS[id];
  const sourcesOf = sources as Partial<Record<ComparisonRow, string[]>>;
  const rows = COMPARISON_ROWS.filter((row) => sourcesOf[row]);
  const beta = isBetaMode();
  // Preise und Limits nur aus lib/plans.ts
  const paid = pricingPlans().filter((p) => p.kind === "paid");
  const list = (value: (p: (typeof paid)[number]) => string | null) =>
    paid.map((p) => `${p.name} ${value(p)}`).join(", ");
  const values = {
    prices: list((p) => p.monthly),
    storages: list((p) => p.storage),
    free: formatBytes(PLANS.free.storageBytes),
    beta: formatBytes(BETA_PLAN.storageBytes),
    hour: formatDecimalBytes(filmBytes(60, 50)),
    film: formatDecimalBytes(filmBytes(10, 50)),
    name,
  };
  const other: ComparisonId = id === "pixieset" ? "picTime" : "pixieset";

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6">
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-balance text-primary sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-5 text-lg text-muted-foreground">{t("intro")}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          {tc("disclosure", { name, date: formatPostDate(CHECKED_ON) })}
        </p>
        {beta && (
          <p className="mt-6 rounded-2xl border bg-accent/50 p-4 text-sm text-accent-foreground">
            {tc("betaNote", values)}
          </p>
        )}
      </header>

      <section aria-labelledby="vergleich-titel" className="mt-14">
        <h2
          id="vergleich-titel"
          className="font-display text-3xl font-semibold tracking-tight"
        >
          {tc("tableTitle")}
        </h2>
        <table
          data-testid="comparison-table"
          className="mt-6 block w-full text-left text-sm md:table"
        >
          <thead className="sr-only md:not-sr-only md:table-header-group">
            <tr className="border-b">
              <th scope="col" className="p-3">
                {tc("topic")}
              </th>
              <th scope="col" className="p-3">
                {tc("us")}
              </th>
              <th scope="col" className="p-3">
                {name}
              </th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {rows.map((row) => (
              <tr
                key={row}
                className="block border-b py-4 md:table-row md:py-0"
              >
                <th
                  scope="row"
                  className="block py-1 align-top font-semibold md:table-cell md:w-36 md:p-3"
                >
                  {tc(`topics.${row}`)}
                </th>
                <td className="block py-1 align-top md:table-cell md:p-3">
                  <span aria-hidden className="font-medium md:hidden">
                    {tc("us")}:{" "}
                  </span>
                  {tc(`ours.${row}`, values)}
                </td>
                <td className="block py-1 align-top md:table-cell md:p-3">
                  <span aria-hidden className="font-medium md:hidden">
                    {name}:{" "}
                  </span>
                  {t(`rows.${row}`)}{" "}
                  {sourcesOf[row]!.map((url, i, all) => (
                    <a
                      key={url}
                      href={url}
                      rel="nofollow noopener noreferrer"
                      className="mr-1 text-xs text-primary underline"
                      aria-label={tc("sourceLabel", {
                        topic: tc(`topics.${row}`),
                        n: i + 1,
                      })}
                    >
                      {all.length > 1
                        ? `${tc("source")} ${i + 1}`
                        : tc("source")}
                    </a>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted-foreground">
          {tc("tableNote", { name, date: formatPostDate(CHECKED_ON) })}
        </p>
      </section>

      <section aria-labelledby="film-titel" className="mt-14 max-w-3xl">
        <h2
          id="film-titel"
          className="font-display text-3xl font-semibold tracking-tight"
        >
          {t("videoTitle")}
        </h2>
        <p className="mt-4 leading-relaxed">{t("videoText", values)}</p>
        <Link
          href="/rechner/speicherplatz"
          className="mt-3 inline-block text-primary underline"
        >
          {tc("calculatorLink")}
        </Link>
      </section>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <Reasons
          id="anderer-titel"
          title={tc("otherBetter", { name })}
          items={t.raw("otherBetter") as TextBlock[]}
        />
        <Reasons
          id="wir-titel"
          title={tc("weBetter")}
          items={t.raw("weBetter") as TextBlock[]}
        />
      </div>

      <section aria-labelledby="umstieg-titel" className="mt-14 max-w-3xl">
        <h2
          id="umstieg-titel"
          className="font-display text-3xl font-semibold tracking-tight"
        >
          {tc("switchTitle", { name })}
        </h2>
        <p className="mt-4 leading-relaxed">{t("switchText")}</p>
      </section>

      <div className="mt-14 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg" className="rounded-full">
          <Link href="/login">{beta ? tBeta("startFree") : tHome("cta")}</Link>
        </Button>
        {DEMO_READY && (
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link href={DEMO_PATH}>{tHome("demoCta")}</Link>
          </Button>
        )}
        <Button asChild size="lg" variant="outline" className="rounded-full">
          <Link href="/preise">{tc("pricing")}</Link>
        </Button>
      </div>
      <nav
        aria-label={tc("moreLabel")}
        className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm"
      >
        <Link href="/fuer-fotografen" className="text-primary underline">
          {tc("photographers")}
        </Link>
        <Link href="/fuer-videografen" className="text-primary underline">
          {tc("videographers")}
        </Link>
        <Link href={COMPARISONS[other].path} className="text-primary underline">
          {tc("compareWith", { name: COMPARISONS[other].name })}
        </Link>
      </nav>
    </main>
  );
}
