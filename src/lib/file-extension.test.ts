import { describe, expect, it } from "vitest";

import {
  extFromContentType,
  extFromFormat,
  videoExtFromName,
  withExt,
} from "./file-extension";

describe("file extensions", () => {
  it("maps sharp formats", () => {
    expect(extFromFormat("jpeg")).toBe("jpg");
    expect(extFromFormat("tiff")).toBe("tif");
    expect(extFromFormat("png")).toBe("png");
    expect(extFromFormat("heif")).toBeNull();
    expect(extFromFormat(undefined)).toBeNull();
  });

  it("maps content types, ignoring parameters and case", () => {
    expect(extFromContentType("image/JPEG")).toBe("jpg");
    expect(extFromContentType("video/quicktime; charset=binary")).toBe("mov");
    expect(extFromContentType("application/octet-stream")).toBeNull();
    expect(extFromContentType(undefined)).toBeNull();
  });

  it("takes only known video extensions from file names", () => {
    expect(videoExtFromName("Trauung.MOV")).toBe("mov");
    expect(videoExtFromName("film.mp4")).toBe("mp4");
    expect(videoExtFromName("film.exe")).toBeNull();
    expect(videoExtFromName("film")).toBeNull();
  });

  it("appends the extension only when known", () => {
    expect(withExt("anna-1", "jpg")).toBe("anna-1.jpg");
    expect(withExt("anna-1", null)).toBe("anna-1");
  });
});
