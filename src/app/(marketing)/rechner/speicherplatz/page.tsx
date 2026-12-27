import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { ClientMessages } from "@/components/client-messages";
import { StorageCalculator } from "@/components/marketing/storage-calculator";
import { Button } from "@/components/ui/button";
import { isBetaMode } from "@/lib/plans";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Calculator");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: { canonical: "/rechner/speicherplatz" },
  };
}

export default async function StorageCalculatorPage() {
  const [t, tBeta, tHome] = await Promise.all([
    getTranslations("Calculator"),
    getTranslations("Beta"),
    getTranslations("HomePage"),
  ]);
  const beta = isBetaMode();
  const notes = t.raw("notes") as { title: string; text: string }[];
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-balance text-primary sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">{t("intro")}</p>
      </header>
      <div className="mt-10">
        <ClientMessages namespaces={["Calculator"]}>
          <StorageCalculator beta={beta} />
        </ClientMessages>
      </div>
      <section aria-labelledby="hinweise-titel" className="mt-16">
        <h2
          id="hinweise-titel"
          className="text-center font-display text-3xl font-semibold tracking-tight"
        >
          {t("notesTitle")}
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {notes.map((note) => (
            <div key={note.title}>
              <h3 className="font-display text-lg font-semibold">
                {note.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {note.text}
              </p>
            </div>
          ))}
        </div>
      </section>
      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg" className="rounded-full">
          <Link href="/login">{beta ? tBeta("startFree") : tHome("cta")}</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="rounded-full">
          <Link href="/preise">{t("pricing")}</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="rounded-full">
          <Link href="/fuer-videografen">{t("videographers")}</Link>
        </Button>
      </div>
    </main>
  );
}
