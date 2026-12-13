import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

async function signUp(page: Page, request: APIRequestContext, email: string) {
  await page.goto("/login");
  await page.getByLabel("E-Mail-Adresse").fill(email);
  await page.getByRole("button", { name: "Anmeldelink senden" }).click();
  await expect(page).toHaveURL(/\/login\/check-email/);
  const res = await request.get(
    `/api/test/mailbox?to=${encodeURIComponent(email)}`,
  );
  const { text } = await res.json();
  await page.goto(text.match(/https?:\/\/\S+/)![0]);
  await expect(page).toHaveURL(/\/dashboard/);
}

test("a draft gallery: owner preview, German not-found for others, publish", async ({
  page,
  request,
  browser,
}, testInfo) => {
  await signUp(
    page,
    request,
    `draft+${testInfo.project.name}-${Date.now()}@foto-rose.de`,
  );
  await page.goto("/dashboard/galleries/new");
  await page.getByLabel("Titel").fill("Red Carpet Party");
  await page.getByRole("button", { name: "Galerie anlegen" }).click();
  await expect(page).toHaveURL(/\/dashboard\/galleries\/[0-9a-f-]{36}$/);
  const editorUrl = page.url();

  // the editor says plainly that clients cannot open it yet
  await expect(page.getByTestId("draft-notice")).toContainText("Entwurf");
  const publicPath = await page
    .getByRole("link", { name: "Vorschau im neuen Tab" })
    .getAttribute("href");
  expect(publicPath).toMatch(/^\/g\/red-carpet-party(-\d+)?$/);

  // the owner sees a preview with a banner
  await page.goto(publicPath!);
  await expect(page.getByTestId("preview-banner")).toBeVisible();
  await expect(page.getByTestId("gallery-view")).toBeVisible();

  // anybody else gets a German explanation, not a bare 404
  const visitor = await browser.newContext();
  const other = await visitor.newPage();
  // (streamed page: the status stays 200, the content is what counts)
  await other.goto(publicPath!);
  await expect(
    other.getByRole("heading", { name: "Galerie nicht verfügbar" }),
  ).toBeVisible();

  // one click publishes it
  await page.goto(editorUrl);
  await page.getByRole("button", { name: "Jetzt veröffentlichen" }).click();
  await expect(page.getByText("Die Galerie ist veröffentlicht.")).toBeVisible();
  await expect(page.getByTestId("draft-notice")).toHaveCount(0);

  await other.goto(publicPath!);
  await expect(other.getByTestId("gallery-view")).toBeVisible();
  await expect(other.getByTestId("preview-banner")).toHaveCount(0);
  await visitor.close();
});

test("sending a draft publishes it when the box stays ticked", async ({
  page,
  request,
}, testInfo) => {
  await signUp(
    page,
    request,
    `draftmail+${testInfo.project.name}-${Date.now()}@foto-rose.de`,
  );
  await page.goto("/dashboard/galleries/new");
  await page.getByLabel("Titel").fill("Sommerfest");
  await page.getByRole("button", { name: "Galerie anlegen" }).click();
  await expect(page).toHaveURL(/\/dashboard\/galleries\/[0-9a-f-]{36}$/);

  const client = `kunde+${testInfo.project.name}-${Date.now()}@example.com`;
  await page.getByRole("button", { name: "An Kund:innen senden" }).click();
  await expect(
    page.getByLabel("Galerie beim Senden veröffentlichen"),
  ).toBeChecked();
  await page.getByLabel(/^Empfänger/).fill(client);
  await page.getByRole("button", { name: "Mail senden" }).click();
  await expect(page.getByRole("status")).toHaveText("1 Mail gesendet.");
  await expect(page.getByTestId("draft-notice")).toHaveCount(0);
});
