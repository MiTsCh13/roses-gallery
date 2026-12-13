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

  it("downloads only the chosen list, also from the favorites panel", async () => {
    zip.startZipAction.mockResolvedValue({ ok: false, reason: "empty" });
    renderZip();
    fireEvent.click(
      screen.getByRole("button", { name: "Als ZIP herunterladen" }),
    );
    expect(
      (
        screen.getByRole("radio", {
          name: "Liste „Favoriten“ (2)",
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
    fireEvent.click(screen.getByTestId("zip-direct"));
    await vi.waitFor(() =>
      expect(zip.startZipAction).toHaveBeenCalledWith("anna-ben", "web", "l1"),
    );
    fireEvent.click(
      screen.getByRole("radio", { name: "Alle Fotos der Galerie" }),
    );
    fireEvent.click(screen.getByTestId("zip-direct"));
    await vi.waitFor(() =>
      expect(zip.startZipAction).toHaveBeenLastCalledWith(
        "anna-ben",
        "web",
        undefined,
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
