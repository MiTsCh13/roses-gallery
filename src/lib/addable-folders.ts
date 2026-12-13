/**
 * Ordnernavigation für „Aus der Bibliothek hinzufügen“ im Galerie-Editor:
 * zeigt nur Ordner, in deren Teilbaum noch Medien liegen, die nicht in der
 * Galerie sind – leere oder „ausgeschöpfte“ Ordner bleiben verborgen.
 */
export type TreeFolder = { id: string; name: string; parentId: string | null };
export type FolderMedia = { id: string; folderId: string | null };

export type FolderView = {
  /** Sichtbare Unterordner mit der Zahl hinzufügbarer Medien im Teilbaum. */
  folders: (TreeFolder & { count: number })[];
  /** Hinzufügbare Medien direkt im Ordner. */
  mediaIds: string[];
  /** Pfad von der Bibliothek bis zum Ordner (ohne Wurzel). */
  path: TreeFolder[];
};

export function addableFolderView(
  allFolders: readonly TreeFolder[],
  media: readonly FolderMedia[],
  folderId: string | null,
): FolderView {
  const byId = new Map(allFolders.map((f) => [f.id, f]));
  // a medium in an unknown folder (deleted meanwhile) shows at the root
  const home = (m: FolderMedia) =>
    m.folderId && byId.has(m.folderId) ? m.folderId : null;

  const counts = new Map<string, number>();
  for (const m of media) {
    const seen = new Set<string>();
    for (
      let f = home(m);
      f && !seen.has(f);
      f = byId.get(f)?.parentId ?? null
    ) {
      seen.add(f); // guards against a (corrupt) parent cycle
      counts.set(f, (counts.get(f) ?? 0) + 1);
    }
  }

  const current = folderId && byId.has(folderId) ? folderId : null;
  const path: TreeFolder[] = [];
  const seen = new Set<string>();
  for (let f = current; f && !seen.has(f); f = byId.get(f)?.parentId ?? null) {
    seen.add(f);
    path.unshift(byId.get(f)!);
  }

  return {
    folders: allFolders
      .filter((f) => f.parentId === current && (counts.get(f.id) ?? 0) > 0)
      .map((f) => ({ ...f, count: counts.get(f.id)! }))
      .sort((a, b) => a.name.localeCompare(b.name, "de")),
    mediaIds: media.filter((m) => home(m) === current).map((m) => m.id),
    path,
  };
}
