"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ChevronRight, Folder as FolderIcon, Upload } from "lucide-react";

import {
  addGalleryMediaAction,
  deleteGalleryMediaAction,
  removeGalleryMediaAction,
  reorderGalleryMediaAction,
  setGalleryCoverAction,
} from "@/app/dashboard/galleries/actions";
import { Button } from "@/components/ui/button";
import { addableFolderView, type TreeFolder } from "@/lib/addable-folders";
import {
  clickSelect,
  emptySelection,
  pruneSelection,
  toggleAll,
  type Selection,
} from "@/lib/selection";
import { browserTransport, uploadPhoto } from "@/lib/upload-client";
import { uploadVideoFile } from "@/lib/video-upload-client";

type Item = { id: string; type: "photo" | "video"; ready?: boolean };
type LibraryItem = Item & { folderId?: string | null };

/** Server actions take at most 500 ids per call. */
async function inBatches(
  ids: string[],
  action: (batch: string[]) => Promise<unknown>,
) {
  for (let i = 0; i < ids.length; i += 500) {
    await action(ids.slice(i, i + 500));
  }
}

function Grid({
  items,
  selected,
  onSelect,
  testId,
  label,
  coverId,
  onMove,
}: {
  coverId?: string | null;
  onMove?: (fromId: string, toId: string) => void;
  items: Item[];
  selected: ReadonlySet<string>;
  onSelect: (id: string, shift: boolean) => void;
  testId: string;
  label: string;
}) {
  const t = useTranslations("GalleryEditor");
  const [dragId, setDragId] = useState<string | null>(null);
  return (
    <ul
      data-testid={testId}
      className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5"
    >
      {items.map((m, i) => (
        <li
          key={m.id}
          draggable={Boolean(onMove)}
          data-media-id={m.id}
          onDragStart={() => setDragId(m.id)}
          onDragEnd={() => setDragId(null)}
          onDragOver={(e) => onMove && e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (onMove && dragId && dragId !== m.id) onMove(dragId, m.id);
            setDragId(null);
          }}
          className={dragId === m.id ? "opacity-50" : undefined}
        >
          <div
            onClick={(e) => onSelect(m.id, e.shiftKey)}
            className={`relative block aspect-square cursor-pointer overflow-hidden rounded-md bg-muted ${selected.has(m.id) ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
          >
            {m.type === "photo" && m.ready === false ? (
              <span
                data-testid="media-processing"
                className="flex size-full animate-pulse items-center justify-center p-1 text-center text-xs text-muted-foreground"
              >
                {t("processing")}
              </span>
            ) : m.type === "photo" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/library/thumb/${m.id}`}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            ) : (
              <span className="relative flex size-full items-center justify-center text-2xl">
                {/* poster frame; hidden again if the CDN has none */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/library/thumb/${m.id}`}
                  alt=""
                  loading="lazy"
                  data-testid="video-poster"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                  className="absolute inset-0 size-full object-cover"
                />
                <span className="relative rounded-full bg-black/50 px-2 text-white">
                  ▶
                </span>
                <span className="sr-only">{t("video")}</span>
              </span>
            )}
            {coverId === m.id && (
              <span className="absolute right-1.5 bottom-1.5 rounded bg-background/90 px-1.5 py-0.5 text-xs">
                {t("isCover")}
              </span>
            )}
            <input
              type="checkbox"
              checked={selected.has(m.id)}
              readOnly
              // onClick, not onChange: only the click carries shiftKey
              onClick={(e) => {
                e.stopPropagation();
                onSelect(m.id, e.shiftKey);
              }}
              aria-label={t("select", { label, n: i + 1 })}
              className="absolute top-1.5 left-1.5 size-4"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Leiste über einem Raster: Alle auswählen, Zähler, Aktionen. */
function SelectionBar({
  testId,
  allSelected,
  count,
  onToggleAll,
  children,
}: {
  testId: string;
  allSelected: boolean;
  count: number;
  onToggleAll: () => void;
  children?: React.ReactNode;
}) {
  const t = useTranslations("GalleryEditor");
  return (
    <div
      data-testid={testId}
      className="flex flex-wrap items-center gap-2 rounded-md border bg-card p-2 text-sm"
    >
      <Button type="button" variant="outline" size="sm" onClick={onToggleAll}>
        {allSelected ? t("clearSelection") : t("selectAll")}
      </Button>
      <span aria-live="polite" data-testid={`${testId}-count`}>
        {count > 0 ? t("selectedCount", { count }) : t("selectHint")}
      </span>
      {children && (
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {children}
        </div>
      )}
    </div>
  );
}

export function GalleryMediaPanel({
  galleryId,
  coverMediaId,
  inGallery: serverItems,
  addable,
  folders = [],
}: {
  galleryId: string;
  coverMediaId: string | null;
  inGallery: Item[];
  addable: LibraryItem[];
  folders?: TreeFolder[];
}) {
  const t = useTranslations("GalleryEditor");
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [dropping, setDropping] = useState(false);
  const [uploads, setUploads] = useState<
    {
      id: number;
      name: string;
      state: "uploading" | "done" | "error";
      loaded: number;
      total: number;
    }[]
  >([]);
  const nextUpload = useRef(0);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [chosenState, setChosen] = useState<Selection>(emptySelection);
  const [markedState, setMarked] = useState<Selection>(emptySelection);
  const [pending, start] = useTransition();
  const [inGallery, setInGallery] = useOptimistic(
    serverItems,
    (_: Item[], next: Item[]) => next,
  );

  const galleryOrder = inGallery.map((m) => m.id);
  const marked = pruneSelection(markedState, galleryOrder);
  const view = addableFolderView(
    folders,
    addable.map((m) => ({ id: m.id, folderId: m.folderId ?? null })),
    folderId,
  );
  const addableById = new Map(addable.map((m) => [m.id, m]));
  const visibleAddable = view.mediaIds.map((id) => addableById.get(id)!);
  // a selection survives folder changes, as long as the media are still addable
  const chosen = pruneSelection(
    chosenState,
    addable.map((m) => m.id),
  );
  const chosenHere = view.mediaIds.filter((id) => chosen.selected.has(id));

  const persist = (next: Item[]) => {
    start(async () => {
      setInGallery(next);
      await reorderGalleryMediaAction(
        galleryId,
        next.map((m) => m.id),
      );
    });
  };
  // moves `fromId` to the position of `toId`
  const move = (fromId: string, toId: string) => {
    const from = inGallery.findIndex((m) => m.id === fromId);
    const to = inGallery.findIndex((m) => m.id === toId);
    if (from < 0 || to < 0) return;
    const next = [...inGallery];
    next.splice(to, 0, next.splice(from, 1)[0]);
    persist(next);
  };
  const uploadFiles = async (files: File[]) => {
    const jobs = files.map((file) => ({ id: nextUpload.current++, file }));
    const mark = (id: number, state: "uploading" | "done" | "error") =>
      setUploads((all) => all.map((u) => (u.id === id ? { ...u, state } : u)));
    const progress = (id: number, loaded: number) =>
      setUploads((all) => all.map((u) => (u.id === id ? { ...u, loaded } : u)));
    setUploads((all) => [
      ...all,
      ...jobs.map((j) => ({
        id: j.id,
        name: j.file.name,
        state: "uploading" as const,
        loaded: 0,
        total: j.file.size,
      })),
    ]);
    const queue = [...jobs];
    const worker = async () => {
      for (let j = queue.shift(); j; j = queue.shift()) {
        try {
          const { mediaId } = j.file.type.startsWith("video/")
            ? await uploadVideoFile(j.file, {
                onProgress: (loaded) => progress(j.id, loaded),
              })
            : await uploadPhoto(j.file, browserTransport, {
                signal: new AbortController().signal,
                onProgress: (loaded) => progress(j.id, loaded),
              });
          await addGalleryMediaAction(galleryId, [mediaId]);
          mark(j.id, "done");
          router.refresh();
        } catch {
          mark(j.id, "error");
        }
      }
    };
    await Promise.all(Array.from({ length: 3 }, worker));
  };
  const pickFiles = (list: FileList | null) => {
    if (list?.length) void uploadFiles(Array.from(list));
    if (fileInput.current) fileInput.current.value = "";
  };
  const markedIds = galleryOrder.filter((id) => marked.selected.has(id));
  const single = markedIds.length === 1 ? markedIds[0] : null;
  const shift = (delta: number) => {
    if (!single) return;
    const i = inGallery.findIndex((m) => m.id === single);
    const target = inGallery[i + delta];
    if (target) move(single, target.id);
  };
  // the cover can be any single marked photo
  const coverCandidate = single
    ? inGallery.find((m) => m.id === single && m.type === "photo")
    : undefined;

  return (
    <section
      aria-labelledby="media-title"
      data-testid="media-dropzone"
      className="space-y-6"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes("Files")) {
          e.preventDefault();
          setDropping(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setDropping(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer?.files?.length) return;
        e.preventDefault();
        setDropping(false);
        pickFiles(e.dataTransfer.files);
      }}
    >
      <div className="space-y-3">
        <h2 id="media-title" className="text-lg font-medium">
          {t("mediaTitle", { count: inGallery.length })}
        </h2>
        {inGallery.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("mediaEmpty")}</p>
        ) : (
          <>
            <SelectionBar
              testId="gallery-selection"
              allSelected={markedIds.length === inGallery.length}
              count={markedIds.length}
              onToggleAll={() => setMarked(toggleAll(marked, galleryOrder))}
            >
              {markedIds.length > 0 && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!coverCandidate || pending}
                    onClick={() =>
                      start(async () => {
                        if (coverCandidate) {
                          await setGalleryCoverAction(
                            galleryId,
                            coverCandidate.id,
                          );
                        }
                        setMarked(emptySelection);
                      })
                    }
                  >
                    {t("makeCover")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!single || pending}
                    onClick={() => shift(-1)}
                  >
                    {t("moveEarlier")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!single || pending}
                    onClick={() => shift(1)}
                  >
                    {t("moveLater")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        await inBatches(markedIds, (ids) =>
                          removeGalleryMediaAction(galleryId, ids),
                        );
                        setMarked(emptySelection);
                      })
                    }
                  >
                    {t("removeSelected", { count: markedIds.length })}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => {
                      if (
                        !window.confirm(
                          t("deleteConfirm", { count: markedIds.length }),
                        )
                      )
                        return;
                      start(async () => {
                        await inBatches(markedIds, (ids) =>
                          deleteGalleryMediaAction(galleryId, ids),
                        );
                        setMarked(emptySelection);
                      });
                    }}
                  >
                    {t("deleteSelected", { count: markedIds.length })}
                  </Button>
                </>
              )}
            </SelectionBar>
            <p className="text-xs text-muted-foreground">{t("orderHint")}</p>
            <Grid
              items={inGallery}
              selected={marked.selected}
              onSelect={(id, shiftKey) =>
                setMarked(clickSelect(marked, galleryOrder, id, shiftKey))
              }
              testId="gallery-media"
              label={t("gallery")}
              coverId={coverMediaId}
              onMove={move}
            />
          </>
        )}
      </div>

      <div
        data-testid="gallery-upload-box"
        className={`flex flex-col items-center gap-3 rounded-lg border-2 border-dashed p-6 text-center ${dropping ? "border-primary bg-accent" : "border-border"}`}
      >
        <Upload aria-hidden className="size-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{t("dropHint")}</p>
        <Button type="button" onClick={() => fileInput.current?.click()}>
          {t("uploadFiles")}
        </Button>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/tiff,video/*"
          className="sr-only"
          aria-label={t("uploadFiles")}
          data-testid="gallery-file-input"
          onChange={(e) => pickFiles(e.target.files)}
        />
        {uploads.length > 0 && (
          <ul
            className="w-full space-y-1 text-left text-sm"
            data-testid="gallery-uploads"
          >
            {uploads.map((u) => (
              <li key={u.id} data-state={u.state} className="space-y-1">
                <div className="flex gap-2">
                  <span className="truncate">{u.name}</span>
                  <span className="ml-auto shrink-0 text-muted-foreground">
                    {u.state === "uploading"
                      ? `${Math.min(100, Math.round((u.loaded / Math.max(1, u.total)) * 100))} %`
                      : t(`upload.${u.state}`)}
                  </span>
                </div>
                {u.state === "uploading" && (
                  <progress
                    className="h-2 w-full"
                    max={u.total}
                    value={u.loaded}
                    aria-label={u.name}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3" data-testid="picker">
        <h3 className="text-base font-medium">
          {t("addFromLibraryTitle", { count: addable.length })}
        </h3>
        {addable.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("pickerEmpty")}</p>
        ) : (
          <>
            <nav
              aria-label={t("pickerPath")}
              className="flex flex-wrap items-center gap-1 text-sm"
            >
              <button
                type="button"
                className="underline-offset-2 hover:underline"
                onClick={() => setFolderId(null)}
                aria-current={view.path.length === 0 ? "page" : undefined}
              >
                {t("library")}
              </button>
              {view.path.map((f, i) => (
                <span key={f.id} className="flex items-center gap-1">
                  <ChevronRight
                    aria-hidden
                    className="size-3.5 text-muted-foreground"
                  />
                  <button
                    type="button"
                    className="underline-offset-2 hover:underline"
                    onClick={() => setFolderId(f.id)}
                    aria-current={
                      i === view.path.length - 1 ? "page" : undefined
                    }
                  >
                    {f.name}
                  </button>
                </span>
              ))}
            </nav>
            {view.folders.length > 0 && (
              <ul
                className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                data-testid="picker-folders"
              >
                {view.folders.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => setFolderId(f.id)}
                      className="flex w-full items-center gap-2 rounded-md border bg-card px-3 py-2 text-left text-sm hover:bg-accent"
                    >
                      <FolderIcon
                        aria-hidden
                        className="size-4 shrink-0 text-primary"
                      />
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {f.count}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {visibleAddable.length > 0 && (
              <>
                <SelectionBar
                  testId="picker-selection"
                  allSelected={chosenHere.length === view.mediaIds.length}
                  count={chosen.selected.size}
                  onToggleAll={() =>
                    setChosen(
                      chosenHere.length === view.mediaIds.length
                        ? {
                            selected: new Set(
                              [...chosen.selected].filter(
                                (id) => !view.mediaIds.includes(id),
                              ),
                            ),
                            anchor: null,
                          }
                        : {
                            selected: new Set([
                              ...chosen.selected,
                              ...view.mediaIds,
                            ]),
                            anchor: chosen.anchor,
                          },
                    )
                  }
                >
                  <Button
                    type="button"
                    size="sm"
                    disabled={chosen.selected.size === 0 || pending}
                    onClick={() =>
                      start(async () => {
                        await inBatches([...chosen.selected], (ids) =>
                          addGalleryMediaAction(galleryId, ids),
                        );
                        setChosen(emptySelection);
                      })
                    }
                  >
                    {t("addSelected", { count: chosen.selected.size })}
                  </Button>
                </SelectionBar>
                <Grid
                  items={visibleAddable}
                  selected={chosen.selected}
                  onSelect={(id, shiftKey) =>
                    setChosen(clickSelect(chosen, view.mediaIds, id, shiftKey))
                  }
                  testId="picker-grid"
                  label={t("library")}
                />
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
