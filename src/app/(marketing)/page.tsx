import type { Metadata } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import {
  Check,
  Download,
  Heart,
  Mail,
  Palette,
  PiggyBank,
  ShieldCheck,
} from "lucide-react";

import { AUDIENCE_PATHS } from "@/components/marketing/audience-page";
import { ScreenshotSection } from "@/components/marketing/screenshots";
import { Button } from "@/components/ui/button";
import { listPosts } from "@/lib/blog";
import { DEMO_PATH, DEMO_READY } from "@/lib/demo-gallery";
import { isBetaMode } from "@/lib/plans";
import { buildStructuredData, jsonLd } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("HomePage");
  return {
    // Nur hier: Der Standardtitel im Root-Layout gilt auch für Kundengalerien.
    title: { absolute: t("metaTitle") },
    description: t(isBetaMode() ? "metaDescriptionBeta" : "metaDescription"),
    alternates: { canonical: "/" },
  };
}

/** Beiträge auf der Startseite; Entwürfe werden nie verlinkt. */
const HOME_POSTS = [
  "hochzeitsfotos-ausliefern",
  "favoritenauswahl-brautpaar",
  "hochzeitsvideos-ohne-qualitaetsverlust-ausliefern",
];

type TextBlock = { title: string; text: string };

const FEATURE_ICONS = [Palette, Download, Heart, Mail, ShieldCheck, PiggyBank];

export default function HomePage() {
  const t = useTranslations("HomePage");
  const tPricing = useTranslations("Pricing");
  const tAudience = useTranslations("Audience");
  const highlights = t.raw("highlights") as string[];
  const features = t.raw("features") as TextBlock[];
  const steps = t.raw("steps") as TextBlock[];
  const faq = t.raw("faq") as { q: string; a: string }[];
  const published = listPosts({ includeDrafts: false });
  const posts = HOME_POSTS.map((slug) =>
    published.find((p) => p.slug === slug),
  ).filter((p) => p !== undefined);
  return (
    <main className="flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(buildStructuredData(siteUrl(), t("tagline"))),
        }}
      />
      <section className="bg-gradient-to-b from-accent/60 via-background to-background px-4 py-20 text-center sm:px-6 sm:py-28">
        <div className="mx-auto flex max-w-3xl flex-col items-center">
          <p className="rounded-full bg-secondary px-4 py-1 text-sm text-secondary-foreground">
            {t("eyebrow")}
          </p>
          <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight text-balance text-primary sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            {t("tagline")}
          </p>
          <ul className="mt-6 flex flex-col gap-2 text-left text-sm sm:items-center">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check aria-hidden className="mt-0.5 size-4 text-primary" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="rounded-full">
              <Link href="/login">{t("cta")}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full"
            >
              {DEMO_READY ? (
                <Link href={DEMO_PATH}>{t("demoCta")}</Link>
              ) : (
                <Link href="#funktionen">{t("secondaryCta")}</Link>
              )}
            </Button>
          </div>
        </div>
      </section>

      <ScreenshotSection
        title={t("screenshotsTitle")}
        shots={["galleryDesktop", "galleryMobile"]}
      />

      <section
        id="funktionen"
        aria-labelledby="funktionen-titel"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6"
      >
        <h2
          id="funktionen-titel"
          className="text-center font-display text-3xl font-semibold tracking-tight"
        >
          {t("featuresTitle")}
        </h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => {
            const Icon = FEATURE_ICONS[i] ?? Check;
            return (
              <li
                key={f.title}
                className="rounded-2xl border bg-card p-6 shadow-xs"
              >
                <Icon aria-hidden className="size-6 text-primary" />
                <h3 className="mt-3 font-display text-lg font-semibold">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        aria-labelledby="zielgruppen-titel"
        className="mx-auto w-full max-w-4xl px-4 pb-16 sm:px-6"
      >
        <h2
          id="zielgruppen-titel"
          className="text-center font-display text-2xl font-semibold tracking-tight"
        >
          {tAudience("common.navLabel")}
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {(["photographers", "videographers"] as const).map((key) => (
            <li key={key}>
              <Link
                href={AUDIENCE_PATHS[key]}
                className="block h-full rounded-2xl border bg-card p-6 transition hover:border-primary/40"
              >
                <span className="font-display text-lg font-semibold text-primary">
                  {tAudience(
                    key === "photographers"
                      ? "common.forPhotographers"
                      : "common.forVideographers",
                  )}
                </span>
                <span className="mt-2 block text-sm text-muted-foreground">
                  {tAudience(`${key}.intro`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="schritte-titel"
        className="bg-accent/40 px-4 py-16 sm:px-6"
      >
        <div className="mx-auto max-w-6xl">
          <h2
            id="schritte-titel"
            className="text-center font-display text-3xl font-semibold tracking-tight"
          >
            {t("stepsTitle")}
          </h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-3">
            {steps.map((step, i) => (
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
        aria-labelledby="faq-titel"
        className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6"
      >
        <h2
          id="faq-titel"
          className="text-center font-display text-3xl font-semibold tracking-tight"
        >
          {t("faqTitle")}
        </h2>
        <div className="mt-8 divide-y rounded-2xl border bg-card">
          {faq.map((item) => (
            <details key={item.q} className="group px-5 py-4">
              <summary className="cursor-pointer font-medium">{item.q}</summary>
              <p className="mt-2 text-sm text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {posts.length > 0 && (
        <section
          aria-labelledby="blog-titel"
          className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6"
        >
          <h2
            id="blog-titel"
            className="text-center font-display text-3xl font-semibold tracking-tight"
          >
            {t("blogTitle")}
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {posts.map((post) => (
              <li key={post.slug}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="block h-full rounded-2xl border bg-card p-6 transition hover:border-primary/40"
                >
                  <span className="font-display text-lg font-semibold text-primary">
                    {post.title}
                  </span>
                  <span className="mt-2 block text-sm text-muted-foreground">
                    {post.description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground">
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            {t("closingTitle")}
          </h2>
          <p className="mt-3 opacity-90">{t("closingText")}</p>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="mt-6 rounded-full"
          >
            <Link href="/login">{t("cta")}</Link>
          </Button>
          <Link href="/preise" className="mt-4 text-sm underline">
            {tPricing("landingLink")}
          </Link>
        </div>
      </section>
    </main>
  );
}
