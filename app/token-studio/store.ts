import { useSyncExternalStore } from "react";
import { byId, create, list, normalize, sections, type Design, type FileKind } from "./core.ts";
import { names, starters } from "./starters.ts";

export const foundations = [["color", "Color"], ["spacing", "Spacing"], ["shape", "Corners"], ["typography", "Type"]] as const;
export const isFoundation = (id: string) => foundations.some(([key]) => key === id);
export type PreviewMode = "light" | "dark" | "both";
export type OutputFile = FileKind | "tsx";
type View = { sel: string; mode: PreviewMode; file: OutputFile; tsx: string; closed: string[] };
/** A named design with its own undo history, so undo can't carry one system's state into another. */
type System = { id: string; name: string; created: number; design: Design; past: Design[]; future: Design[] };
type State = View & Pick<System, "design" | "past" | "future"> & { id: string; systems: System[]; unreadable: number; unsaved: boolean };

/**
 * Browser-local. Separate from the records of earlier versions, which only /examples/page-editor reads.
 * Each system has a record of its own, so tabs working on different systems never write the same one.
 * `storageKey` held the only design before there were several. It is read as the first system and never written.
 */
export const storageKey = "bambiui.token-studio.v1", systemKey = "bambiui.token-studio.system.v1.", viewKey = "bambiui.token-studio.view.v1";
/** Set once the starters were added, so a deleted one stays away. */
export const startersKey = "bambiui.token-studio.starters.v1";
const begin: System[] = starters.map(({ id, name, design }, created) => ({ id, name, created, design: design(), past: [], future: [] })), [first] = begin;
const initial: State = { design: first.design, past: first.past, future: first.future, id: first.id, systems: begin, unreadable: 0, unsaved: false, sel: "button", mode: "light", file: "css", tsx: "button", closed: [] };
let state = initial;
let loaded = false;
let gesture = { key: "", at: 0 };
/** The text of each record as this tab last read or wrote it. Any other text in storage came from another tab. */
const seen = new Map<string, string>();
const listeners = new Set<() => void>();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const current = () => state.systems.find(({ id }) => id === state.id)!;

function set(next: Partial<State>) {
  state = { ...state, ...next };
  const { design, past, future } = current();
  state = { ...state, design, past, future };
  listeners.forEach(notify => notify());
}
const change = (next: Partial<System>) => set({ systems: state.systems.map(system => system.id === state.id ? { ...system, ...next } : system) });

function save({ id, name, created, design } = current()) {
  // `catalog` tells a design that included everything from one that left something out, after the catalog grows.
  const text = JSON.stringify({ name, created, design, catalog: list.length });
  let unsaved = false;
  try { localStorage.setItem(systemKey + id, text); seen.set(id, text); } catch { unsaved = true; /* private mode or a full disk: keep working in memory */ }
  if (unsaved !== state.unsaved) set({ unsaved });
}

/** Kept per tab as well, so a reload stays on the system this tab had open. */
function saveView() {
  const { id, sel, mode, file, tsx, closed } = state, text = JSON.stringify({ active: id, sel, mode, file, tsx, closed });
  try { sessionStorage.setItem(viewKey, text); localStorage.setItem(viewKey, text); } catch { /* as above */ }
}

function parse(text: string | null) {
  try { return JSON.parse(text ?? "null"); } catch { return null; }
}

/** Null when any part of it can't be read. */
function readDesign(saved: { design?: Record<string, unknown>; catalog?: unknown } | null): Design | null {
  if (!saved?.design) return null;
  try {
    const { include, ...rest } = saved.design;
    return normalize(Array.isArray(include) && include.length === saved.catalog ? rest : saved.design);
  } catch { return null; }
}

/** Takes in what other tabs saved. It runs before every change, so a change starts from the newest copy. Unreadable records stay as they are. */
function sync(spare = current()) {
  const texts = new Map<string, string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      if (key.startsWith(systemKey)) texts.set(key.slice(systemKey.length), localStorage.getItem(key)!);
    }
  } catch { return; }
  // A system storage never took lives on in this tab. One that was stored and is gone was deleted in another tab.
  const systems = state.systems.filter(({ id }) => !seen.has(id) && !texts.has(id));
  let unreadable = 0;
  for (const [id, text] of texts) {
    const mine = state.systems.find(system => system.id === id);
    if (mine && seen.get(id) === text) { systems.push(mine); continue; }
    const saved = parse(text), design = readDesign(saved);
    if (!design) { unreadable++; continue; }
    seen.set(id, text);
    systems.push({ id, name: typeof saved.name === "string" && saved.name.trim() || "Untitled", created: Number(saved.created) || 0, design, past: [], future: [] });
  }
  if (!systems.length) { seen.delete(spare.id); systems.push(texts.has(spare.id) ? { ...spare, id: newId() } : spare); }
  systems.sort((a, b) => a.created - b.created || (a.id < b.id ? -1 : 1));
  if (unreadable === state.unreadable && systems.length === state.systems.length && systems.every((system, i) => system === state.systems[i])) return;
  gesture = { key: "", at: 0 };
  set({ systems, unreadable, id: (systems.find(({ id }) => id === state.id) ?? systems[0]).id });
}

/** False when the open system was deleted in another tab: a change meant for it must not land on the next one. */
function ready() {
  const { id } = state;
  sync();
  return state.id === id;
}

function load() {
  loaded = true;
  let old = null, view = null;
  try {
    old = parse(localStorage.getItem(storageKey));
    view = parse(sessionStorage.getItem(viewKey)) ?? parse(localStorage.getItem(viewKey)) ?? old;
  } catch { /* storage is blocked */ }
  const known = (id: unknown) => typeof id === "string" && (byId.has(id) || isFoundation(id));
  state = {
    ...state, systems: [],
    id: typeof view?.active === "string" ? view.active : initial.id,
    sel: known(view?.sel) ? view.sel : initial.sel,
    mode: ["light", "dark", "both"].includes(view?.mode) ? view.mode : initial.mode,
    file: ["css", "tokens", "tsx", "tailwind", "json", "dtcg"].includes(view?.file) ? view.file : initial.file,
    tsx: byId.has(view?.tsx) ? view.tsx : initial.tsx,
    closed: Array.isArray(view?.closed) ? sections.filter(name => view.closed.includes(name)) : [],
  };
  const mine = readDesign(old), spare = mine ? { ...first, name: "My design", design: mine } : first;
  sync(spare);
  if (!state.systems.length) set({ systems: [spare], id: spare.id });
  addStarters();
  addEventListener("storage", ({ key }) => { if (key === null || key.startsWith(systemKey)) sync(); });
  addEventListener("pageshow", () => sync());
}

/** Once per browser, next to what is already there. All of them are stored, or a reload would only find some. */
function addStarters() {
  try {
    if (localStorage.getItem(startersKey)) return;
    const extra = begin.slice(1).filter(({ id }) => localStorage.getItem(systemKey + id) === null);
    set({ systems: [...state.systems, ...extra].sort((a, b) => a.created - b.created) });
    for (const system of state.systems) if (!seen.has(system.id)) save(system);
    if (!state.unsaved) localStorage.setItem(startersKey, "1");
  } catch { /* storage is blocked: the starters aren't kept, so they aren't offered */ }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loaded) load();
  return () => { listeners.delete(listener); };
}

export const useStudio = () => useSyncExternalStore(subscribe, () => state, () => initial);

export function show(view: Partial<View>) {
  set(view.sel && byId.has(view.sel) ? { ...view, tsx: view.sel } : view);
  saveView();
}

/** Change a copy of the design. Changes with the same key in quick succession, like a slider drag, are one undo step. */
export function edit(apply: (design: Design) => void, key = "") {
  if (!ready()) return;
  const now = Date.now(), same = key !== "" && gesture.key === key && now - gesture.at < 800;
  gesture = { key, at: now };
  const design = structuredClone(state.design);
  apply(design);
  change({ design, future: [], past: same ? state.past : [...state.past, state.design].slice(-100) });
  save();
}

export function undo() {
  const design = ready() && state.past.at(-1);
  if (!design) return;
  gesture = { key: "", at: 0 };
  change({ design, past: state.past.slice(0, -1), future: [...state.future, state.design] });
  save();
}

export function redo() {
  const design = ready() && state.future.at(-1);
  if (!design) return;
  gesture = { key: "", at: 0 };
  change({ design, future: state.future.slice(0, -1), past: [...state.past, state.design] });
  save();
}

function activate(id: string, systems = state.systems) {
  gesture = { key: "", at: 0 };
  set({ systems, id });
  saveView();
}

export function openSystem(id: string) {
  sync();
  if (state.systems.some(system => system.id === id)) activate(id);
}

/** Adds a system and opens it. Returns its name, which gets a number when the wanted one is taken. */
export function addSystem(asked?: string, design = create()) {
  sync();
  const wanted = asked ?? names.find(name => !state.systems.some(system => system.name === name)) ?? names[0];
  // The first system isn't stored until something changes. Once another one is, it has to be too.
  if (!seen.has(state.id)) save();
  let name = wanted;
  for (let n = 2; state.systems.some(system => system.name === name); n++) name = `${wanted} ${n}`;
  const system = { id: newId(), name, created: Date.now(), design: structuredClone(design), past: [], future: [] };
  activate(system.id, [...state.systems, system]);
  save();
  return name;
}

export function renameSystem(name: string) {
  if (!ready()) return;
  change({ name });
  save();
}

/** Deletes the open system and opens its neighbor. The last one stays. */
export function deleteSystem() {
  if (!ready() || state.systems.length < 2) return;
  const { id } = state, at = state.systems.findIndex(system => system.id === id), systems = state.systems.filter(system => system.id !== id);
  try { localStorage.removeItem(systemKey + id); } catch { /* storage is blocked, so it was never stored */ }
  seen.delete(id);
  activate(systems[Math.max(0, at - 1)].id, systems);
}

export const replaceDesign = (design: Design) => edit(current => { Object.assign(current, design); });
/** A starter goes back to how it came, any other system to the defaults. */
export const resetDesign = () => replaceDesign((starters.find(({ id }) => id === state.id)?.design ?? create)());
export const setBrandColor = (color: string) => edit(design => { design.foundation.color.source = color; }, "brand");
