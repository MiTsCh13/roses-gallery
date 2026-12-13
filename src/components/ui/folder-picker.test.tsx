// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FolderPicker, folderOptions } from "./folder-picker";

const folders = [
  { id: "b", name: "Trauung", parentId: null },
  { id: "a", name: "Getting Ready", parentId: null },
  { id: "c", name: "Ringe", parentId: "b" },
];

afterEach(cleanup);

describe("folderOptions", () => {
  it("lists the root first, then folders as a sorted, indented tree", () => {
    expect(folderOptions(folders, "Bibliothek")).toEqual([
      { id: null, name: "Bibliothek", depth: 0 },
      { id: "a", name: "Getting Ready", depth: 1 },
      { id: "b", name: "Trauung", depth: 1 },
      { id: "c", name: "Ringe", depth: 2 },
    ]);
  });
});

describe("FolderPicker", () => {
  function setup(currentFolderId: string | null = null) {
    const onSelect = vi.fn();
    render(
      <FolderPicker
        label="Verschieben nach …"
        rootLabel="Bibliothek"
        folders={folders}
        currentFolderId={currentFolderId}
        onSelect={onSelect}
      />,
    );
    return onSelect;
  }

  it("opens a listbox and picks a folder by click", () => {
    const onSelect = setup();
    fireEvent.click(screen.getByRole("button", { name: /Verschieben nach/ }));
    expect(screen.getAllByRole("option")).toHaveLength(4);
    fireEvent.click(screen.getByRole("option", { name: "Ringe" }));
    expect(onSelect).toHaveBeenCalledWith("c");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("supports the keyboard and closes on Escape", () => {
    const onSelect = setup("a");
    const trigger = screen.getByRole("button", { name: /Verschieben nach/ });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const list = screen.getByRole("listbox");
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith("b");

    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("ignores the folder that is already shown", () => {
    const onSelect = setup("a");
    fireEvent.click(screen.getByRole("button", { name: /Verschieben nach/ }));
    fireEvent.click(screen.getByRole("option", { name: "Getting Ready" }));
    expect(onSelect).not.toHaveBeenCalled();
  });
});
