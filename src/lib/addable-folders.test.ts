import { describe, expect, it } from "vitest";

import { addableFolderView } from "./addable-folders";

const folders = [
  { id: "party", name: "Party", parentId: null },
  { id: "trauung", name: "Trauung", parentId: null },
  { id: "kirche", name: "Kirche", parentId: "trauung" },
  { id: "leer", name: "Leer", parentId: null },
];
const media = [
  { id: "m1", folderId: null },
  { id: "m2", folderId: "kirche" },
  { id: "m3", folderId: "kirche" },
  { id: "m4", folderId: "party" },
  { id: "m5", folderId: "geloescht" },
];

describe("addableFolderView", () => {
  it("shows root media and only folders with addable media, counted per subtree", () => {
    const view = addableFolderView(folders, media, null);
    expect(view.mediaIds).toEqual(["m1", "m5"]);
    expect(view.folders.map((f) => [f.name, f.count])).toEqual([
      ["Party", 1],
      ["Trauung", 2],
    ]);
    expect(view.path).toEqual([]);
  });

  it("navigates into nested folders with a path", () => {
    const view = addableFolderView(folders, media, "kirche");
    expect(view.mediaIds).toEqual(["m2", "m3"]);
    expect(view.folders).toEqual([]);
    expect(view.path.map((f) => f.name)).toEqual(["Trauung", "Kirche"]);
  });

  it("falls back to the root for an unknown folder", () => {
    expect(addableFolderView(folders, media, "nope").path).toEqual([]);
  });

  it("survives a parent cycle", () => {
    const cyclic = [
      { id: "a", name: "A", parentId: "b" },
      { id: "b", name: "B", parentId: "a" },
    ];
    const view = addableFolderView(cyclic, [{ id: "x", folderId: "a" }], "a");
    expect(view.mediaIds).toEqual(["x"]);
    expect(view.path.map((f) => f.id)).toEqual(["b", "a"]);
  });
});
