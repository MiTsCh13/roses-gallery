/**
 * Mehrfachauswahl wie im Dateimanager: Klick schaltet ein Element um und
 * merkt es als Anker; Shift+Klick wählt alles zwischen Anker und Element aus
 * (in beide Richtungen) und lässt die übrige Auswahl stehen.
 */
export type Selection = {
  selected: ReadonlySet<string>;
  anchor: string | null;
};

export const emptySelection: Selection = { selected: new Set(), anchor: null };

export function clickSelect(
  state: Selection,
  /** Alle sichtbaren Elemente in Anzeige-Reihenfolge. */
  order: readonly string[],
  id: string,
  shift: boolean,
): Selection {
  const to = order.indexOf(id);
  const from = state.anchor === null ? -1 : order.indexOf(state.anchor);
  if (shift && from !== -1 && to !== -1) {
    const [lo, hi] = from < to ? [from, to] : [to, from];
    const next = new Set(state.selected);
    for (const item of order.slice(lo, hi + 1)) next.add(item);
    // the anchor stays, so a second Shift+click re-spans from it
    return { selected: next, anchor: state.anchor };
  }
  const next = new Set(state.selected);
  if (!next.delete(id)) next.add(id);
  return { selected: next, anchor: id };
}

/** „Alle auswählen“, oder – sind schon alle gewählt – Auswahl aufheben. */
export function toggleAll(
  state: Selection,
  order: readonly string[],
): Selection {
  const all = order.length > 0 && order.every((id) => state.selected.has(id));
  return all
    ? emptySelection
    : { selected: new Set(order), anchor: state.anchor };
}

/** Entfernt Elemente, die nicht mehr angezeigt werden (z. B. nach Löschen). */
export function pruneSelection(
  state: Selection,
  order: readonly string[],
): Selection {
  const visible = new Set(order);
  const kept = [...state.selected].filter((id) => visible.has(id));
  if (kept.length === state.selected.size) return state;
  return {
    selected: new Set(kept),
    anchor: state.anchor && visible.has(state.anchor) ? state.anchor : null,
  };
}
