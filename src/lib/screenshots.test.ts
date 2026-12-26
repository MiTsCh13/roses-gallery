import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import messages from "../../messages/de.json";
import {
  SCREENSHOTS,
  visibleScreenshots,
  type ScreenshotKey,
} from "@/lib/screenshots";

const keys = Object.keys(SCREENSHOTS) as ScreenshotKey[];

describe("screenshots", () => {
  it("never shows placeholders in production", () => {
    const all = {
      ...SCREENSHOTS,
      editor: { ...SCREENSHOTS.editor, ready: true },
      favorites: { ...SCREENSHOTS.favorites, ready: false },
    };
    expect(
      visibleScreenshots(["editor", "favorites"], "production", all),
    ).toEqual(["editor"]);
    expect(
      visibleScreenshots(["editor", "favorites"], "development", all),
    ).toEqual(["editor", "favorites"]);
  });

  it.each(keys)("%s has texts, and a file once it is ready", (key) => {
    expect(messages.Screenshots[key].alt).not.toBe("");
    expect(messages.Screenshots[key].caption).not.toBe("");
    const { ready, src } = SCREENSHOTS[key];
    if (ready) {
      expect(existsSync(path.join(process.cwd(), "public", src))).toBe(true);
    }
  });
});
