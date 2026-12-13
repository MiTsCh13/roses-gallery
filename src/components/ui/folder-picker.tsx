"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Folder, FolderInput, Library } from "lucide-react";

import { cn } from "@/lib/utils";

export type PickerFolder = {
  id: string;
  name: string;
  parentId: string | null;
};

type Option = { id: string | null; name: string; depth: number };

/** Folders as an indented tree: parents first, siblings by name. */
export function folderOptions(
  folders: readonly PickerFolder[],
  rootLabel: string,
): Option[] {
  const children = new Map<string | null, PickerFolder[]>();
  for (const f of folders) {
    // a parent that is not in the list (should not happen) counts as root
    const parent = folders.some((p) => p.id === f.parentId) ? f.parentId : null;
    children.set(parent, [...(children.get(parent) ?? []), f]);
  }
  const out: Option[] = [{ id: null, name: rootLabel, depth: 0 }];
  const walk = (parent: string | null, depth: number) => {
    const list = [...(children.get(parent) ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name, "de"),
    );
    for (const f of list) {
      out.push({ id: f.id, name: f.name, depth });
      walk(f.id, depth + 1);
    }
  };
  walk(null, 1);
  return out;
}

/**
 * „Verschieben nach …“: a button that opens a styled list of folders instead
 * of the browser's native select. Listbox pattern with keyboard support
 * (arrows, Home/End, Enter, Escape) and focus returning to the trigger.
 */
export function FolderPicker({
  label,
  rootLabel,
  folders,
  currentFolderId,
  disabled,
  onSelect,
}: {
  label: string;
  rootLabel: string;
  folders: readonly PickerFolder[];
  /** The folder being shown; offered, but marked, since moving there is a no-op. */
  currentFolderId?: string | null;
  disabled?: boolean;
  onSelect: (folderId: string | null) => void;
}) {
  const options = useMemo(
    () => folderOptions(folders, rootLabel),
    [folders, rootLabel],
  );
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const baseId = useId();

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    if (open)
      document
        .getElementById(`${baseId}-${active}`)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, baseId]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const choose = (i: number) => {
    const option = options[i];
    close();
    if (option && option.id !== (currentFolderId ?? null)) onSelect(option.id);
  };

  return (
    <div ref={wrapper} className="relative">
      <button
        ref={trigger}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setActive(0);
          setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setActive(0);
            setOpen(true);
          }
        }}
        className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
      >
        <FolderInput className="size-4" aria-hidden />
        {label}
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <ul
          ref={list}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${baseId}-${active}`}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, options.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Home") {
              e.preventDefault();
              setActive(0);
            } else if (e.key === "End") {
              e.preventDefault();
              setActive(options.length - 1);
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              choose(active);
            } else if (e.key === "Escape" || e.key === "Tab") {
              e.preventDefault();
              close();
            }
          }}
          className="absolute top-full left-0 z-20 mt-1 max-h-72 w-64 overflow-auto rounded-md border bg-card p-1 text-sm text-foreground shadow-lg focus:outline-none"
        >
          {options.map((o, i) => {
            const current = o.id === (currentFolderId ?? null);
            return (
              <li
                key={o.id ?? "root"}
                id={`${baseId}-${i}`}
                role="option"
                aria-selected={i === active}
                aria-disabled={current || undefined}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(i)}
                style={{ paddingLeft: `${0.5 + o.depth * 1}rem` }}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-sm py-1.5 pr-2",
                  i === active && "bg-accent text-accent-foreground",
                  current && "cursor-default text-muted-foreground",
                )}
              >
                {o.id === null ? (
                  <Library className="size-4 shrink-0" aria-hidden />
                ) : (
                  <Folder className="size-4 shrink-0" aria-hidden />
                )}
                <span className="truncate">{o.name}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
