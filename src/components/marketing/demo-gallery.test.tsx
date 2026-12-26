// @vitest-environment jsdom
import { existsSync } from "node:fs";
import path from "node:path";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "../../../messages/de.json";
import { DEMO_PHOTOS, DEMO_VIDEO } from "@/lib/demo-gallery";
import { SYSTEM_THEMES } from "@/lib/themes";
import { DemoGallery } from "./demo-gallery";

const actions = vi.hoisted(() => ({
  toggleFavoriteAction: vi.fn(),
  createListAction: vi.fn(),
  deleteListAction: vi.fn(),
  sendListAction: vi.fn(),
  emailLinkAction: vi.fn(),
  recordPlayAction: vi.fn(),
}));
vi.mock("@/app/g/[slug]/favorites-actions", () => actions);

const t = messages.PublicGallery;

function renderDemo() {
  render(
    <NextIntlClientProvider locale="de" messages={messages}>
      <DemoGallery
        listName="Favoriten"
        title="Demo"
        config={SYSTEM_THEMES[2].config}
        tiles={[
          { id: "a", src: "/a.webp", alt: "Foto 1" },
          { id: "b", src: "/b.webp", alt: "Foto 2" },
          { id: "v", video: { title: "Film", fileUrl: "/v.mp4" } },
        ]}
      />
    </NextIntlClientProvider>,
  );
}

afterEach(cleanup);

describe("DemoGallery", () => {
  it("keeps favorites on the page and never calls the server", async () => {
    renderDemo();
    expect(
      screen.getByRole("heading", { level: 2, name: "Demo" }),
    ).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByLabelText(t.favoritesEmail)).toBeNull();

    fireEvent.click(screen.getAllByTestId("favorite-button")[0]);
    await screen.findByText("Favoriten (1)");
    fireEvent.click(screen.getAllByTestId("favorite-button")[1]);
    await screen.findByText("Favoriten (2)");
    fireEvent.click(screen.getAllByTestId("favorite-button")[0]);
    await screen.findByText("Favoriten (1)");

    fireEvent.click(screen.getByTestId("favorites-filter"));
    expect(screen.getAllByTestId("gallery-tile")).toHaveLength(1);
    fireEvent.click(screen.getByTestId("favorites-filter"));

    fireEvent.click(screen.getByRole("button", { name: t.favoritesSend }));
    await screen.findByText(t.favoritesMessage.demo_sent);

    fireEvent.change(screen.getByLabelText(t.favoritesNewList), {
      target: { value: "Album" },
    });
    fireEvent.click(screen.getByRole("button", { name: t.favoritesCreate }));
    await screen.findByText("Album (0)");

    fireEvent.click(screen.getByRole("button", { name: "Film" }));
    expect(screen.getByTestId("file-video").getAttribute("src")).toBe("/v.mp4");

    for (const action of Object.values(actions)) {
      expect(action).not.toHaveBeenCalled();
    }
  });

  it("has all files in public/", () => {
    for (const file of [
      ...DEMO_PHOTOS.map((p) => p.src),
      DEMO_VIDEO.src,
      DEMO_VIDEO.poster,
    ]) {
      expect(existsSync(path.join(process.cwd(), "public", file)), file).toBe(
        true,
      );
    }
  });
});
