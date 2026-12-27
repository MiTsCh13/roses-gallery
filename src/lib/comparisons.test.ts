import { describe, expect, it } from "vitest";

import messages from "../../messages/de.json";
import {
  CHECKED_ON,
  COMPARISON_ROWS,
  COMPARISONS,
  type ComparisonId,
} from "@/lib/comparisons";
import { WEBSITE_PATHS } from "@/lib/seo";

const ids = Object.keys(COMPARISONS) as ComparisonId[];

describe("comparisons", () => {
  it("has a check date", () => {
    expect(CHECKED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it.each(ids)("%s: every claim has a source on the provider's site", (id) => {
    const rows = messages.Comparison[id].rows as Record<string, string>;
    const sources = COMPARISONS[id].sources as Record<string, string[]>;
    expect(Object.keys(rows).sort()).toEqual(Object.keys(sources).sort());
    const host = id === "pixieset" ? "pixieset.com" : "pic-time.com";
    for (const url of Object.values(sources).flat()) {
      const { protocol, hostname } = new URL(url);
      expect(protocol).toBe("https:");
      expect(hostname === host || hostname.endsWith(`.${host}`)).toBe(true);
    }
    expect(WEBSITE_PATHS).toContain(COMPARISONS[id].path);
  });

  it("describes our side for every row", () => {
    expect(Object.keys(messages.Comparison.ours).sort()).toEqual(
      [...COMPARISON_ROWS].sort(),
    );
  });
});
