import { describe, expect, it } from "vitest";

import {
  clickSelect,
  emptySelection,
  pruneSelection,
  toggleAll,
} from "./selection";

const order = ["a", "b", "c", "d", "e"];
const ids = (s: { selected: ReadonlySet<string> }) => [...s.selected].sort();

describe("clickSelect", () => {
  it("toggles a single item and remembers it as anchor", () => {
    const one = clickSelect(emptySelection, order, "b", false);
    expect(ids(one)).toEqual(["b"]);
    expect(one.anchor).toBe("b");
    expect(ids(clickSelect(one, order, "b", false))).toEqual([]);
  });

  it("selects the range between anchor and target with Shift", () => {
    const start = clickSelect(emptySelection, order, "b", false);
    expect(ids(clickSelect(start, order, "d", true))).toEqual(["b", "c", "d"]);
  });

  it("works backwards too", () => {
    const start = clickSelect(emptySelection, order, "d", false);
    expect(ids(clickSelect(start, order, "a", true))).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });

  it("keeps earlier picks outside the range", () => {
    let s = clickSelect(emptySelection, order, "e", false);
    s = clickSelect(s, order, "a", false);
    s = clickSelect(s, order, "b", true);
    expect(ids(s)).toEqual(["a", "b", "e"]);
  });

  it("treats Shift without an anchor as a plain click", () => {
    const s = clickSelect(emptySelection, order, "c", true);
    expect(ids(s)).toEqual(["c"]);
    expect(s.anchor).toBe("c");
  });
});

describe("toggleAll", () => {
  it("selects everything, then clears", () => {
    const all = toggleAll(emptySelection, order);
    expect(ids(all)).toEqual(order);
    expect(ids(toggleAll(all, order))).toEqual([]);
  });

  it("does nothing sensible for an empty list", () => {
    expect(ids(toggleAll(emptySelection, []))).toEqual([]);
  });
});

describe("pruneSelection", () => {
  it("drops items that are no longer shown", () => {
    const s = toggleAll(emptySelection, order);
    const anchored = { ...s, anchor: "e" };
    const pruned = pruneSelection(anchored, ["a", "b"]);
    expect(ids(pruned)).toEqual(["a", "b"]);
    expect(pruned.anchor).toBeNull();
  });
});
