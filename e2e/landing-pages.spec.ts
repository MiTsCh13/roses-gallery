import { expect, test } from "@playwright/test";

import messages from "../messages/de.json";

test("storage calculator: start values without JavaScript, updates on input", async ({
  page,
  request,
}) => {
  const html = await (await request.get("/rechner/speicherplatz")).text();
  expect(html).toContain("273,75 GB");

  await page.goto("/rechner/speicherplatz");
  await expect(page.getByTestId("per-year")).toHaveText("273,75 GB");
  await expect(page.getByTestId("calculator-plan")).toContainText("Bouquet");
  await page.getByLabel(messages.Calculator.fields.weddings).fill("4");
  await expect(page.getByTestId("per-year")).toHaveText("43,8 GB");
  await expect(page.getByTestId("calculator-plan")).toContainText("Bud");
  await page.getByLabel(messages.Calculator.fields.weddings).fill("");
  await page.getByLabel(messages.Calculator.fields.photos).focus();
  await expect(
    page.getByLabel(messages.Calculator.fields.weddings),
  ).toHaveValue("1");
});

for (const [path, name] of [
  ["/vergleich/pixieset-alternative", "Pixieset"],
  ["/vergleich/pic-time-alternative", "Pic-Time"],
]) {
  test(`comparison with ${name}: sources, date and fair sections`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
    await expect(page.getByText(/Stand: \d+\. \S+ \d{4}/)).toBeVisible();
    const rows = page.getByTestId("comparison-table").locator("tbody tr");
    for (const row of await rows.all()) {
      await expect(row.locator('a[rel~="nofollow"]').first()).toBeVisible();
    }
    await expect(
      page.getByRole("heading", { name: `Wann ${name} besser passt` }),
    ).toBeVisible();
    // no unresolved placeholders or message keys
    const text = await page.getByRole("main").innerText();
    expect(text).not.toMatch(/\{\w+\}|Comparison\./);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("videographers page explains the online handover", async ({ page }) => {
  await page.goto("/fuer-videografen");
  const { stepsTitle, sizeTitle } = messages.Audience.videographers.delivery;
  await expect(page.getByRole("heading", { name: stepsTitle })).toBeVisible();
  await expect(page.getByRole("heading", { name: sizeTitle })).toBeVisible();
  await expect(page.getByRole("row", { name: /^10 Min\./ })).toContainText(
    "3,75 GB",
  );
});
