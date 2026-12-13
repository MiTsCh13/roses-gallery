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

test("library: folders, upload into a folder, move and delete", async ({
  page,
  request,
}, testInfo) => {
  await signUp(
    page,
    request,
    `library+${testInfo.project.name}-${Date.now()}@foto-rose.de`,
  );
  page.on("dialog", (d) => void d.accept());

  await page.getByRole("link", { name: "Bibliothek" }).click();
  await expect(page.getByText("Hier ist noch nichts.")).toBeVisible();

  await page.getByLabel("Ordnername").fill("Trauung");
  await page.getByRole("button", { name: "Neuer Ordner" }).click();
  await page
    .getByTestId("folder-list")
    .getByRole("link", { name: /Trauung/ })
    .click();
  await expect(page).toHaveURL(/folder=/);

  await page.getByTestId("file-input").setInputFiles([
    { name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(1024, 1) },
    {
      // > 8 MiB part size → multipart upload
      name: "gross.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.alloc(9 * 1024 * 1024, 2),
    },
    {
      name: "trauung.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.alloc(2 * 1024 * 1024, 7),
    },
    { name: "x.gif", mimeType: "image/gif", buffer: Buffer.alloc(10) },
  ]);
  const list = page.getByTestId("upload-list");
  await expect(list.locator('[data-state="done"]')).toHaveCount(3);
  await expect(list.locator('[data-state="error"]')).toContainText(
    "Dateityp wird nicht unterstützt",
  );
  // Without a worker the photo stays in "wird verarbeitet".
  const grid = page.getByTestId("media-grid");
  await expect(grid.locator("li")).toHaveCount(3);

  // Shift+click selects the range in between.
  const boxes = grid.getByRole("checkbox");
  await boxes.nth(0).click();
  await boxes.nth(2).click({ modifiers: ["Shift"] });
  await expect(page.getByTestId("selection-count")).toHaveText("3 ausgewählt");
  await page.getByRole("button", { name: "Auswahl aufheben" }).click();
  await expect(grid.locator('li[data-selected="true"]')).toHaveCount(0);

  // Move to the root: it disappears from the folder, shows up in the root.
  await page.getByRole("button", { name: "Alle auswählen" }).click();
  await expect(grid.locator('li[data-selected="true"]')).toHaveCount(3);
  await page.getByRole("button", { name: "Verschieben nach …" }).click();
  await page.getByRole("option", { name: "Bibliothek" }).click();
  await expect(page.getByText("Hier ist noch nichts.")).toBeVisible();
  await page
    .getByRole("link", { name: "Bibliothek", exact: true })
    .last()
    .click();
  await expect(page.getByTestId("media-grid").locator("li")).toHaveCount(3);

  // Delete it for good.
  await page.getByRole("button", { name: "Alle auswählen" }).click();
  await page
    .getByTestId("selection-bar")
    .getByRole("button", { name: "Löschen" })
    .click();
  await expect(page.getByTestId("media-grid")).toHaveCount(0);

  // Deleting the folder works too.
  await page.getByRole("button", { name: "Ordner „Trauung“ löschen" }).click();
  await expect(page.getByTestId("folder-list")).toHaveCount(0);
});

test("library: preview and download the original of a ready video", async ({
  page,
  request,
}, testInfo) => {
  await signUp(
    page,
    request,
    `library-video+${testInfo.project.name}-${Date.now()}@foto-rose.de`,
  );
  await page.goto("/dashboard/library", { waitUntil: "networkidle" });
  await page.getByTestId("file-input").setInputFiles({
    name: "film.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.alloc(1024 * 1024, 3),
  });
  await expect(
    page.getByTestId("upload-list").locator('[data-state="done"]'),
  ).toHaveCount(1);
  const tile = page.getByTestId("media-grid").locator("li").first();
  // Not ready yet: no preview/download buttons.
  await expect(tile.getByRole("button", { name: "Ansehen" })).toHaveCount(0);

  const mediaId = await tile.getAttribute("data-id");
  expect(
    (
      await page.request.post("/api/test/video-ready", { data: { mediaId } })
    ).ok(),
  ).toBe(true);
  await page.reload();
  await expect(tile).toHaveAttribute("data-status", "ready");

  await tile.getByRole("button", { name: "Ansehen" }).click();
  await expect(page.getByTestId("library-player")).toHaveAttribute(
    "src",
    /\/api\/test\/player\/.+token=/,
  );
  await page.getByRole("button", { name: "Schließen" }).click();
  await expect(page.getByTestId("library-player")).toHaveCount(0);

  const download = page.waitForEvent("download");
  await tile.getByRole("button", { name: "Original laden" }).click();
  expect((await download).suggestedFilename()).toBe("original.mp4");
});
