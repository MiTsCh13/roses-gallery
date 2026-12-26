import Image from "next/image";
import { useTranslations } from "next-intl";

import {
  SCREENSHOTS,
  visibleScreenshots,
  type ScreenshotKey,
} from "@/lib/screenshots";
import { cn } from "@/lib/utils";

/**
 * Abschnitt mit Produkt-Screenshots. Ohne fertige Bilder entfällt er in
 * Produktion ganz; in der Entwicklung stehen markierte Platzhalter.
 */
export function ScreenshotSection({
  title,
  shots,
}: {
  title: string;
  shots: readonly ScreenshotKey[];
}) {
  const t = useTranslations("Screenshots");
  const visible = visibleScreenshots(shots);
  if (visible.length === 0) return null;
  return (
    <section
      aria-labelledby="screenshots-titel"
      className="mx-auto w-full max-w-6xl px-4 pt-16 sm:px-6"
    >
      <h2
        id="screenshots-titel"
        className="text-center font-display text-3xl font-semibold tracking-tight"
      >
        {title}
      </h2>
      <div className="mt-10 flex flex-col items-center justify-center gap-8 sm:flex-row sm:items-end">
        {visible.map((key) => {
          const { src, width, height, ready } = SCREENSHOTS[key];
          const portrait = height > width;
          const frame = "h-auto w-full rounded-2xl border shadow-xs";
          return (
            <figure
              key={key}
              className={cn(
                "w-full min-w-0",
                portrait ? "max-w-56 shrink-0" : "max-w-3xl flex-1",
              )}
            >
              {ready ? (
                <Image
                  src={src}
                  alt={t(`${key}.alt`)}
                  width={width}
                  height={height}
                  sizes={portrait ? "224px" : "(min-width: 640px) 768px, 100vw"}
                  className={frame}
                />
              ) : (
                <div
                  data-testid="screenshot-placeholder"
                  style={{ aspectRatio: `${width} / ${height}` }}
                  className={cn(
                    frame,
                    "flex flex-col items-center justify-center gap-2 border-2 border-dashed border-primary bg-accent/40 p-4 text-center text-sm",
                  )}
                >
                  <strong>{t("placeholder")}</strong>
                  <span className="max-w-full break-all">{src}</span>
                  <span>
                    {width} × {height}
                  </span>
                </div>
              )}
              <figcaption className="mt-3 text-center text-sm text-muted-foreground">
                {t(`${key}.caption`)}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
