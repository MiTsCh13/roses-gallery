import { getTranslations } from "next-intl/server";

export default async function GalleryNotFound() {
  const t = await getTranslations("PublicGallery");
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3 px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t("notFoundTitle")}
      </h1>
      <p className="text-muted-foreground">{t("notFoundText")}</p>
    </main>
  );
}
