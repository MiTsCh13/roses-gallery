"use client";

import { useState } from "react";

import {
  FavoritesPanel,
  FavoritesProvider,
} from "@/components/gallery/favorites";
import {
  GalleryView,
  type GalleryViewProps,
} from "@/components/gallery/gallery-view";
import { createDemoFavorites } from "@/lib/demo-gallery";

/** Die echte Galerie-Ansicht, Favoriten bleiben nur auf dieser Seite. */
export function DemoGallery({
  listName,
  ...view
}: { listName: string } & Omit<GalleryViewProps, "headingLevel">) {
  const [backend] = useState(() => createDemoFavorites(listName));
  return (
    <FavoritesProvider
      slug={null}
      localBackend={backend}
      initial={{ lists: [], hasEmail: false }}
    >
      <GalleryView {...view} headingLevel="h2" />
      <FavoritesPanel />
    </FavoritesProvider>
  );
}
