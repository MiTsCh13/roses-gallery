import type { GalleryViewTile } from "@/components/gallery/gallery-view";

const PLACEHOLDERS = 8;

/**
 * Live design preview: every medium of the gallery in its order (D-169),
 * placeholders when empty. Thumbnails load lazily in the gallery view.
 */
export function previewTiles(
  media: {
    id: string;
    type: string;
    processingStatus?: string;
    width?: number | null;
    height?: number | null;
  }[],
): GalleryViewTile[] {
  if (media.length === 0) {
    return Array.from({ length: PLACEHOLDERS }, (_, n) => ({
      id: `placeholder-${n}`,
    }));
  }
  return media.map((m) => {
    const aspect = m.width && m.height ? m.width / m.height : undefined;
    if (m.type === "video")
      return {
        id: m.id,
        aspect,
        video: { title: "", posterUrl: `/api/library/thumb/${m.id}` },
      };
    // photos still being processed have no thumbnail yet: inert placeholder
    return m.type === "photo" &&
      m.processingStatus !== "processing" &&
      m.processingStatus !== "pending"
      ? { id: m.id, src: `/api/library/thumb/${m.id}`, alt: "", aspect }
      : { id: m.id, aspect };
  });
}
