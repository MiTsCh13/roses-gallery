import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import messages from "../messages/de.json";
import { DEMO_READY } from "../src/lib/demo-gallery";

const demo = messages.Demo;
const gallery = messages.PublicGallery;

test("demo gallery works without signing in", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(demo.title);
  await expect(
    page.getByRole("heading", { level: 2, name: demo.galleryTitle }),
  ).toBeVisible();

  // favorites
  await page.getByTestId("favorite-button").first().click();
  await expect(page.getByText(`${demo.listName} (1)`)).toBeVisible();
  await page.getByTestId("favorites-filter").click();
  await expect(page.getByTestId("gallery-tile")).toHaveCount(1);
  await page.getByTestId("favorites-filter").click();
  await page.getByRole("button", { name: gallery.favoritesSend }).click();
  await expect(
    page.getByText(gallery.favoritesMessage.demo_sent),
  ).toBeVisible();

  // photo and film
  const photo = page.getByRole("button", {
    name: demo.photoAlt.replace("{n}", "1"),
    exact: true,
  });
  await photo.click();
  await expect
    .poll(() =>
      page
        .getByTestId("lightbox-image")
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await page.getByTestId("video-tile").click();
  await expect
    .poll(() =>
      page
        .getByTestId("file-video")
        .evaluate((v: HTMLVideoElement) => v.readyState),
    )
    .toBeGreaterThan(0);
  await page.keyboard.press("Escape");

  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
});

test("demo page is only indexed and linked with real material", async ({
  page,
  request,
}) => {
  await page.goto("/demo");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/demo$/,
  );
  await expect(page.locator('meta[name="robots"]')).toHaveCount(
    DEMO_READY ? 0 : 1,
  );
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml.includes("/demo</loc>")).toBe(DEMO_READY);
  await page.goto("/");
  await expect(page.locator('main a[href="/demo"]')).toHaveCount(
    DEMO_READY ? 1 : 0,
  );
});
