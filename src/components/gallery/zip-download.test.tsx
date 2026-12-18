// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "../../../messages/de.json";
import type { FavoritesState } from "@/lib/favorites";
import { FavoritesPanel, FavoritesProvider } from "./favorites";
import { ZipDownload } from "./zip-download";

const zip = vi.hoisted(() => ({
  startZipAction: vi.fn(),
  requestZipAction: vi.fn(),
}));
vi.mock("@/app/g/[slug]/actions", () => zip);
vi.mock("@/app/g/[slug]/favorites-actions", () => ({
  toggleFavoriteAction: vi.fn(),
  createListAction: vi.fn(),
  deleteListAction: vi.fn(),
  sendListAction: vi.fn(),
  emailLinkAction: vi.fn(),
}));

const state: FavoritesState = {
  hasEmail: false,
  lists: [
    { id: "l1", name: "Favoriten", mediaIds: ["a", "b"] },
    { id: "l2", name: "Leer", mediaIds: [] },
  ],
};

function renderZip() {
  return render(
    <NextIntlClientProvider locale="de" messages={messages}>
      <FavoritesProvider slug="anna-ben" initial={state}>
        <FavoritesPanel canDownload />
        <ZipDownload slug="anna-ben" sizes={["web"]} />
      </FavoritesProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("ZipDownload", () => {
  it("offers the whole gallery or a non-empty list", () => {
    renderZip();
    const scope = screen.getByTestId("zip-scope");
    expect(scope.textContent).toContain("Alle Fotos der Galerie");
    expect(scope.textContent).toContain("Liste „Favoriten“ (2)");
    expect(scope.textContent).not.toContain("Leer");
  });

  it("starts the list's download with one click in the favorites panel", async () => {
    zip.startZipAction.mockResolvedValue({ ok: false, reason: "empty" });
    renderZip();
    fireEvent.click(
      screen.getByRole("button", { name: "Als ZIP herunterladen" }),
    );
    // no second click on „ZIP herunterladen“ needed (bug from the beta test)
    await vi.waitFor(() =>
      expect(zip.startZipAction).toHaveBeenCalledWith("anna-ben", "web", "l1"),
    );
    expect(zip.startZipAction).toHaveBeenCalledTimes(1);
    expect(
      (
        screen.getByRole("radio", {
          name: "Liste „Favoriten“ (2)",
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
    // the outcome shows in the ZIP section
    await screen.findByText("In dieser Auswahl gibt es noch keine Fotos.");
  });

  it("downloads the whole gallery or the chosen list from the ZIP section", async () => {
    zip.startZipAction.mockResolvedValue({ ok: false, reason: "empty" });
    renderZip();
    fireEvent.click(screen.getByTestId("zip-direct"));
    await vi.waitFor(() =>
      expect(zip.startZipAction).toHaveBeenLastCalledWith(
        "anna-ben",
        "web",
        undefined,
      ),
    );
    // the button is disabled while a ZIP is being built
    await screen.findByText("In dieser Auswahl gibt es noch keine Fotos.");
    fireEvent.click(
      screen.getByRole("radio", { name: "Liste „Favoriten“ (2)" }),
    );
    fireEvent.click(screen.getByTestId("zip-direct"));
    await vi.waitFor(() =>
      expect(zip.startZipAction).toHaveBeenLastCalledWith(
        "anna-ben",
        "web",
        "l1",
      ),
    );
  });

  it("shows one link per part for a large download", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    zip.startZipAction.mockResolvedValue({ ok: true, exportId: "e1" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: async () => ({ status: "ready", parts: 3 }),
      }),
    );
    renderZip();
    fireEvent.click(screen.getByTestId("zip-direct"));
    await vi.advanceTimersByTimeAsync(2500);
    const parts = await screen.findByTestId("zip-parts");
    expect(parts.textContent).toContain("aus 3 ZIP-Dateien");
    const links = parts.querySelectorAll("a");
    expect([...links].map((a) => a.getAttribute("href"))).toEqual([
      "/api/g/anna-ben/zip/e1?part=1",
      "/api/g/anna-ben/zip/e1?part=2",
      "/api/g/anna-ben/zip/e1?part=3",
    ]);
    expect(links[1].textContent).toBe("Teil 2 von 3");
  });
});
