// Dateiendungen für Downloads: Manche Browser übernehmen den Dateinamen aus
// `Content-Disposition` wörtlich – fehlt die Endung, lässt sich die Datei
// danach nicht öffnen. Gespeichert wird die Endung ohne Punkt in
// `media.original_ext`; ältere Medien fallen auf den Content-Type zurück.

const BY_FORMAT: Record<string, string> = {
  jpeg: "jpg",
  jpg: "jpg",
  png: "png",
  webp: "webp",
  tiff: "tif",
  tif: "tif",
};

const BY_CONTENT_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/tiff": "tif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/x-m4v": "m4v",
  "video/webm": "webm",
  "video/x-matroska": "mkv",
  "video/x-msvideo": "avi",
  "video/mp2t": "mts",
};

/** Video containers we accept as an extension taken from the file name. */
export const VIDEO_EXTENSIONS = [
  "mp4",
  "mov",
  "m4v",
  "webm",
  "mkv",
  "avi",
  "mts",
  "m2ts",
  "mxf",
] as const;

/** Extension for a sharp format name (`jpeg`, `png`, …), else null. */
export function extFromFormat(format: string | undefined | null) {
  return (format && BY_FORMAT[format.toLowerCase()]) || null;
}

/** Extension for a MIME type, ignoring parameters; else null. */
export function extFromContentType(contentType: string | undefined | null) {
  if (!contentType) return null;
  const type = contentType.split(";")[0].trim().toLowerCase();
  return BY_CONTENT_TYPE[type] ?? null;
}

/** Known video extension of an uploaded file name, else null. */
export function videoExtFromName(name: string) {
  const ext = /\.([A-Za-z0-9]{2,5})$/.exec(name)?.[1]?.toLowerCase();
  return ext && (VIDEO_EXTENSIONS as readonly string[]).includes(ext)
    ? ext
    : null;
}

/** File name with extension; never ends in a bare dot. */
export function withExt(base: string, ext: string | null) {
  return ext ? `${base}.${ext}` : base;
}
