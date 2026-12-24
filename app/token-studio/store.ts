import { useSyncExternalStore } from "react";
import { byId, create, list, normalize, sections, type Design, type FileKind } from "./core.ts";

export const foundations = [["color", "Color"], ["spacing", "Spacing"], ["shape", "Corners"], ["typography", "Type"]] as const;
export const isFoundation = (id: string) => foundations.some(([key]) => key === id);
export type PreviewMode = "light" | "dark" | "both";
export type OutputFile = FileKind | "tsx";
type View = { sel: string; mode: PreviewMode; file: OutputFile; tsx: string; closed: string[] };
type State = View & { design: Design; past: Design[]; future: Design[] };

/** Browser-local. Not part of the legacy recovery allowlist, and never reads or writes those records. */
export const storageKey = "bambiui.token-studio.v1";
const initial: State = { design: create(), sel: "button", mode: "light", file: "css", tsx: "button", closed: [], past: [], future: [] };
let state = initial;
let loaded = false;
let gesture = { key: "", at: 0 };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach(notify => notify());
}

function persist() {
  const { design, sel, mode, file, tsx, closed } = state;
  // `catalog` tells a design that included everything from one that left something out, after the catalog grows.
  try { localStorage.setItem(storageKey, JSON.stringify({ design, sel, mode, file, tsx, closed, catalog: list.length })); } catch { /* private mode or a full disk: keep working in memory */ }
}

function load() {
  loaded = true;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey) ?? "null"); } catch { return; }
  if (!saved?.design) return;
  try {
    const { include, ...rest } = saved.design;
    const everything = Array.isArray(include) && include.length === saved.catalog;
    const known = (id: unknown) => typeof id === "string" && (byId.has(id) || isFoundation(id));
    set({
      design: normalize(everything ? rest : saved.design),
      sel: known(saved.sel) ? saved.sel : initial.sel,
      mode: ["light", "dark", "both"].includes(saved.mode) ? saved.mode : initial.mode,
      file: ["css", "tokens", "tsx", "tailwind", "json", "dtcg"].includes(saved.file) ? saved.file : initial.file,
      tsx: byId.has(saved.tsx) ? saved.tsx : initial.tsx,
      closed: Array.isArray(saved.closed) ? sections.filter(name => saved.closed.includes(name)) : [],
    });
  } catch { /* an unreadable design stays in storage until the next edit replaces it */ }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loaded) load();
  return () => { listeners.delete(listener); };
}

export const useStudio = () => useSyncExternalStore(subscribe, () => state, () => initial);

export function show(view: Partial<View>) {
  set(view.sel && byId.has(view.sel) ? { ...view, tsx: view.sel } : view);
  persist();
}

/** Change a copy of the design. Changes with the same key in quick succession, like a slider drag, are one undo step. */
export function edit(change: (design: Design) => void, key = "") {
  const now = Date.now(), same = key !== "" && gesture.key === key && now - gesture.at < 800;
  gesture = { key, at: now };
  const design = structuredClone(state.design);
  change(design);
  set({ design, future: [], past: same ? state.past : [...state.past, state.design].slice(-100) });
  persist();
}

export function undo() {
  const design = state.past.at(-1);
  if (!design) return;
  gesture = { key: "", at: 0 };
  set({ design, past: state.past.slice(0, -1), future: [...state.future, state.design] });
  persist();
}

export function redo() {
  const design = state.future.at(-1);
  if (!design) return;
  gesture = { key: "", at: 0 };
  set({ design, future: state.future.slice(0, -1), past: [...state.past, state.design] });
  persist();
}

export const replaceDesign = (design: Design) => edit(current => { Object.assign(current, design); });
export const setBrandColor = (color: string) => edit(design => { design.foundation.color.source = color; }, "brand");
