import type { Metadata } from "next";
import { getImageProps } from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";

import { ClientMessages } from "@/components/client-messages";
import { DemoGallery } from "@/components/marketing/demo-gallery";
import { Button } from "@/components/ui/button";
import {
  DEMO_PATH,
  DEMO_PHOTOS,
  DEMO_READY,
  DEMO_VIDEO,
} from "@/lib/demo-gallery";
import { isBetaMode } from "@/lib/plans";
import { SYSTEM_THEMES } from "@/lib/themes";

type TextBlock = { title: string; text: string };

/** Position des Films zwischen den Fotos. */
const VIDEO_AT = 3;
const THEME = SYSTEM_THEMES[2];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Demo");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: { canonical: DEMO_PATH },
    // Platzhalter gehören nicht in den Index.
    ...(DEMO_READY ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function DemoPage() {
  const [t, tBeta, tHome] = await Promise.all([
    getTranslations("Demo"),
    getTranslations("Beta"),
    getTranslations("HomePage"),
  ]);
  const cta = isBetaMode() ? tBeta("startFree") : tHome("cta");
  const optimized = (src: string, width: number, height: number) =>
    getImageProps({ src, width, height, alt: "", sizes: "100vw" }).props;

  const photos = DEMO_PHOTOS.map((photo, i) => {
    const { src, srcSet } = optimized(photo.src, photo.width, photo.height);
    return {
      id: photo.src,
      src,
      srcSet,
      alt: t("photoAlt", { n: i + 1 }),
      aspect: photo.width / photo.height,
    };
  });
  const film = {
    id: DEMO_VIDEO.src,
    aspect: DEMO_VIDEO.width / DEMO_VIDEO.height,
    video: {
      title: t("videoTitle"),
      fileUrl: DEMO_VIDEO.src,
      posterUrl: DEMO_VIDEO.poster,
      durationS: DEMO_VIDEO.durationS,
    },
  };
  const cover = photos[0];

  return (
    <main className="flex flex-1 flex-col">
      <section className="bg-gradient-to-b from-accent/60 to-background px-4 py-14 text-center sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-balance text-primary sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            {t("intro")}
          </p>
          <Button asChild size="lg" className="mt-8 rounded-full">
            <Link href="/login">{cta}</Link>
          </Button>
          {!DEMO_READY && (
            <p
              role="note"
              className="mt-6 rounded-2xl border-2 border-dashed border-primary p-3 text-sm"
            >
              {t("placeholderNote")}
            </p>
          )}
        </div>
      </section>

      <div
        data-testid="demo-gallery"
        className="mx-auto w-full max-w-6xl px-4 sm:px-6"
      >
        <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
          <ClientMessages namespaces={["PublicGallery"]}>
            <DemoGallery
              listName={t("listName")}
              config={THEME.config}
              title={t("galleryTitle")}
              coverUrl={cover.src}
              coverSrcSet={cover.srcSet}
              tiles={[
                ...photos.slice(0, VIDEO_AT),
                film,
                ...photos.slice(VIDEO_AT),
              ]}
            />
          </ClientMessages>
        </div>
      </div>

      <section
        aria-labelledby="demo-mehr-titel"
        className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
      >
        <h2
          id="demo-mehr-titel"
          className="text-center font-display text-3xl font-semibold tracking-tight"
        >
          {t("moreTitle")}
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
          {t("moreIntro")}
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(t.raw("more") as TextBlock[]).map((item) => (
            <li
              key={item.title}
              className="rounded-2xl border bg-card p-6 shadow-xs"
            >
              <Check aria-hidden className="size-6 text-primary" />
              <h3 className="mt-3 font-display text-lg font-semibold">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="rounded-full">
            <Link href="/login">{cta}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link href="/fuer-fotografen">{t("photographers")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link href="/fuer-videografen">{t("videographers")}</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
