// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "../../messages/de.json";

const del = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const add = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const upVideo = vi.hoisted(() =>
  vi
    .fn()
    .mockResolvedValue({ mediaId: "11111111-1111-4111-8111-111111111111" }),
);
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/lib/video-upload-client", () => ({ uploadVideoFile: upVideo }));
const reorder = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const remove = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("@/app/dashboard/galleries/actions", () => ({
  addGalleryMediaAction: add,
  deleteGalleryMediaAction: del,
  removeGalleryMediaAction: remove,
  setGalleryCoverAction: vi.fn(),
  reorderGalleryMediaAction: reorder,
}));

import { GalleryMediaPanel } from "./gallery-media-panel";

afterEach(() => {
  cleanup();
  reorder.mockClear();
  add.mockClear();
});

const items = ["a", "b", "c"].map((id) => ({ id, type: "photo" as const }));

function setup() {
  render(
    <NextIntlClientProvider locale="de" messages={messages}>
      <GalleryMediaPanel
        galleryId="g1"
        coverMediaId={null}
        inGallery={items}
        addable={[]}
      />
    </NextIntlClientProvider>,
  );
}

const order = () =>
  [...screen.getByTestId("gallery-media").querySelectorAll("li")].map(
    (li) => li.dataset.mediaId,
  );

describe("GalleryMediaPanel order", () => {
  it("moves a marked item later and persists the order", async () => {
    setup();
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    fireEvent.click(screen.getByRole("button", { name: "Später" }));
    await vi.waitFor(() =>
      expect(reorder).toHaveBeenCalledWith("g1", ["b", "a", "c"]),
    );
    expect(order()).toEqual(["b", "a", "c"]);
  });

  it("reorders by dragging an item onto another", async () => {
    setup();
    const lis = screen.getByTestId("gallery-media").querySelectorAll("li");
    fireEvent.dragStart(lis[2]);
    fireEvent.drop(lis[0]);
    await vi.waitFor(() =>
      expect(reorder).toHaveBeenCalledWith("g1", ["c", "a", "b"]),
    );
  });

  it("hides the actions without a selection and disables moving several", () => {
    setup();
    expect(screen.queryByRole("button", { name: "Früher" })).toBeNull();
    const boxes = screen.getAllByRole("checkbox");
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[1]);
    expect(
      (screen.getByRole("button", { name: "Früher" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});

describe("GalleryMediaPanel selection", () => {
  const checked = () =>
    screen.getAllByRole("checkbox").map((b) => (b as HTMLInputElement).checked);

  it("selects a range with Shift+click and removes it from the gallery", async () => {
    setup();
    const boxes = screen.getAllByRole("checkbox");
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[2], { shiftKey: true });
    expect(checked()).toEqual([true, true, true]);
    expect(screen.getByTestId("gallery-selection-count").textContent).toBe(
      "3 ausgewählt",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "3 aus Galerie entfernen" }),
    );
    await vi.waitFor(() =>
      expect(remove).toHaveBeenCalledWith("g1", ["a", "b", "c"]),
    );
  });

  it("selects all and clears again", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Alle auswählen" }));
    expect(checked()).toEqual([true, true, true]);
    fireEvent.click(screen.getByRole("button", { name: "Auswahl aufheben" }));
    expect(checked()).toEqual([false, false, false]);
  });

  it("selects by clicking the thumbnail", () => {
    setup();
    const tile = screen
      .getByTestId("gallery-media")
      .querySelector("li > div") as HTMLElement;
    fireEvent.click(tile);
    expect(checked()).toEqual([true, false, false]);
  });
});

describe("GalleryMediaPanel large galleries", () => {
  it("removes more than 500 selected media in batches", async () => {
    const many = Array.from({ length: 501 }, (_, n) => ({
      id: `m${n}`,
      type: "video" as const,
    }));
    render(
      <NextIntlClientProvider locale="de" messages={messages}>
        <GalleryMediaPanel
          galleryId="g1"
          coverMediaId={null}
          inGallery={many}
          addable={[]}
        />
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Alle auswählen" }));
    remove.mockClear();
    fireEvent.click(
      screen.getByRole("button", { name: "501 aus Galerie entfernen" }),
    );
    await vi.waitFor(() => expect(remove).toHaveBeenCalledTimes(2));
    expect(remove.mock.calls[0][1]).toHaveLength(500);
    expect(remove.mock.calls[1][1]).toEqual(["m500"]);
  });
});

describe("GalleryMediaPanel library picker", () => {
  const folders = [
    { id: "f1", name: "Trauung", parentId: null },
    { id: "f2", name: "Leer", parentId: null },
  ];
  const addable = [
    { id: "r1", type: "photo" as const, folderId: null },
    { id: "t1", type: "photo" as const, folderId: "f1" },
    { id: "t2", type: "video" as const, folderId: "f1" },
  ];
  function setupPicker() {
    render(
      <NextIntlClientProvider locale="de" messages={messages}>
        <GalleryMediaPanel
          galleryId="g1"
          coverMediaId={null}
          inGallery={[]}
          addable={addable}
          folders={folders}
        />
      </NextIntlClientProvider>,
    );
  }
  const pickerIds = () =>
    [...screen.getByTestId("picker-grid").querySelectorAll("li")].map(
      (li) => li.dataset.mediaId,
    );

  it("lists only folders with addable media and navigates into them", () => {
    setupPicker();
    expect(screen.getByText("Aus der Bibliothek hinzufügen (3 verfügbar)"));
    expect(pickerIds()).toEqual(["r1"]);
    expect(screen.queryByRole("button", { name: /Leer/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Trauung/ }));
    expect(pickerIds()).toEqual(["t1", "t2"]);
    fireEvent.click(screen.getByRole("button", { name: "Bibliothek" }));
    expect(pickerIds()).toEqual(["r1"]);
  });

  it("keeps the selection across folders and adds everything chosen", async () => {
    setupPicker();
    fireEvent.click(
      within(screen.getByTestId("picker-grid")).getByRole("checkbox"),
    );
    fireEvent.click(screen.getByRole("button", { name: /Trauung/ }));
    fireEvent.click(screen.getByRole("button", { name: "Alle auswählen" }));
    expect(screen.getByTestId("picker-selection-count").textContent).toBe(
      "3 ausgewählt",
    );
    fireEvent.click(screen.getByRole("button", { name: "3 hinzufügen" }));
    await vi.waitFor(() =>
      expect(add).toHaveBeenCalledWith("g1", ["r1", "t1", "t2"]),
    );
  });
});

describe("GalleryMediaPanel delete", () => {
  it("deletes marked media for good only after confirmation", async () => {
    setup();
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const btn = screen.getByRole("button", { name: "1 endgültig löschen" });
    fireEvent.click(btn);
    expect(del).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(btn);
    await vi.waitFor(() => expect(del).toHaveBeenCalledWith("g1", ["b"]));
    confirm.mockRestore();
  });
});

describe("Upload in die Galerie", () => {
  it("zeigt einen Fortschrittsbalken während des Uploads", async () => {
    let report: (loaded: number) => void = () => {};
    let finish: (v: { mediaId: string }) => void = () => {};
    upVideo.mockImplementationOnce(
      (_f: File, o: { onProgress: (n: number) => void }) => {
        report = o.onProgress;
        return new Promise((r) => (finish = r));
      },
    );
    setup();
    const file = new File([new Uint8Array(1000)], "film.mp4", {
      type: "video/mp4",
    });
    fireEvent.change(screen.getByTestId("gallery-file-input"), {
      target: { files: [file] },
    });
    const bar = (await screen.findByRole("progressbar")) as HTMLProgressElement;
    expect(bar.value).toBe(0);
    report(250);
    await screen.findByText("25 %");
    expect(bar.value).toBe(250);
    finish({ mediaId: "11111111-1111-4111-8111-111111111111" });
    await screen.findByText("Hinzugefügt");
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("zeigt das Video-Poster und blendet es bei Fehlern aus", () => {
    render(
      <NextIntlClientProvider locale="de" messages={messages}>
        <GalleryMediaPanel
          galleryId="g1"
          coverMediaId={null}
          inGallery={[{ id: "v1", type: "video", ready: true }]}
          addable={[]}
        />
      </NextIntlClientProvider>,
    );
    const poster = screen.getByTestId("video-poster") as HTMLImageElement;
    expect(poster.getAttribute("src")).toBe("/api/library/thumb/v1");
    fireEvent.error(poster);
    expect(poster.style.display).toBe("none");
  });

  it("zeigt noch nicht verarbeitete Fotos als Platzhalter", () => {
    render(
      <NextIntlClientProvider locale="de" messages={messages}>
        <GalleryMediaPanel
          galleryId="g1"
          coverMediaId={null}
          inGallery={[{ id: "n", type: "photo", ready: false }]}
          addable={[]}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId("media-processing").textContent).toContain(
      "verarbeitet",
    );
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("lädt per Datei-Auswahl hoch und fügt das Medium der Galerie hinzu", async () => {
    setup();
    const file = new File(["x"], "film.mp4", { type: "video/mp4" });
    fireEvent.change(screen.getByTestId("gallery-file-input"), {
      target: { files: [file] },
    });
    await waitFor(() =>
      expect(add).toHaveBeenCalledWith("g1", [
        "11111111-1111-4111-8111-111111111111",
      ]),
    );
    await screen.findByText("Hinzugefügt");
    expect(refresh).toHaveBeenCalled();
  });

  it("zeigt einen Fehler, wenn der Upload scheitert", async () => {
    upVideo.mockRejectedValueOnce(new Error("failed"));
    setup();
    const file = new File(["x"], "film.mp4", { type: "video/mp4" });
    fireEvent.drop(screen.getByTestId("media-dropzone"), {
      dataTransfer: { files: [file], types: ["Files"] },
    });
    await screen.findByText("Fehlgeschlagen");
  });
});
