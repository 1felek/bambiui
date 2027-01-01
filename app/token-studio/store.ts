import { useSyncExternalStore } from "react";
import { byId, create, encode, list, normalize, patch, sections, type Design, type FileKind } from "./core.ts";
import { names, starters } from "./starters.ts";

export const foundations = [["color", "Color"], ["spacing", "Spacing"], ["shape", "Corners"], ["typography", "Type"]] as const;
export const isFoundation = (id: string) => foundations.some(([key]) => key === id);
export type PreviewMode = "light" | "dark" | "both";
export type OutputFile = FileKind | "tsx";
/** What the TSX output shows of a family: the component that `add` installs, or the example of it. */
export type CodeView = "component" | "usage";
type View = { sel: string; mode: PreviewMode; file: OutputFile; tsx: string; code: CodeView; closed: string[] };
/** A named design with its own undo history, so undo can't carry one system's state into another. `from` is the starter it was copied from, `recovered` the recovery records whose work is in it. */
type System = { id: string; name: string; created: number; from?: string; recovered?: string[]; design: Design; past: Design[]; future: Design[] };
/** `unsaved` has the ids of systems whose last changes storage did not take, `recovered` of those shown as a recovery record has them, `unrecoverable` the number of such records that can't be read, `news` what other tabs did to systems of this one. `opened` goes up when another system opens, but not when a change to a starter goes on in its copy, so what is being edited stays on screen. */
type State = View & Pick<System, "design" | "past" | "future"> & { id: string; systems: System[]; unreadable: number; unrecoverable: number; unsaved: string[]; recovered: string[]; news: string; copied: { name: string; from: string } | null; opened: number };

/**
 * Browser-local. Separate from the records of earlier versions, which only /examples/page-editor reads.
 * Each system has a record of its own, so tabs working on different systems never write the same one.
 * `storageKey` held the only design before there were several. It is taken in once as "My design" and never written.
 */
export const storageKey = "bambiui.token-studio.v1", systemKey = "bambiui.token-studio.system.v1.", viewKey = "bambiui.token-studio.view.v1";
/** Set once the design in `storageKey` was taken in, so it stays away when deleted. Earlier versions set it when they stored the starters, after the same step. */
export const startersKey = "bambiui.token-studio.starters.v1";
/**
 * Work that was not saved when its page went away, one record each, under an id of its own. See "Recovery" in docs/token-studio.md.
 * No tab can check a record and write it in one step, so these rules keep work safe without that: a recovery record is written once and never changed,
 * recovering writes to no system, and a recovery record goes only when its work was found stored twice, with time in between for a write of another tab to show up.
 */
export const recoveryKey = "bambiui.token-studio.recovery.v1.";
const firstName = "My design";
const begin: System[] = starters.map(({ id, name, design }, created) => ({ id, name, created, design: design(), past: [], future: [] })), [first] = begin;
export const isStarter = (id: string) => starters.some(starter => starter.id === id);
const initial: State = { design: first.design, past: first.past, future: first.future, id: first.id, systems: begin, unreadable: 0, unrecoverable: 0, unsaved: [], recovered: [], news: "", copied: null, opened: 0, sel: "button", mode: "light", file: "css", tsx: "button", code: "component", closed: [] };
let state = initial;
let loaded = false;
let gesture = { key: "", at: 0 };
/** The design in `storageKey`. As long as it is unchanged it is no work of this tab, and safe there. */
let firstDesign: Design | null = null;
/** 1 when the record of the first version is there and can't be read. */
let damaged = 0;
/** The text of each record as this tab last read or wrote it. Any other text in storage came from another tab. */
const seen = new Map<string, string>();
/** The recovery record that has just the work of this object. Every change makes another object. */
const recordOf = new WeakMap<System, string>();
/** The recovery records that this tab wrote or looked at. */
const known = new Set<string>();
const listeners = new Set<() => void>();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const current = () => state.systems.find(({ id }) => id === state.id)!;
/** With the starters first and the reader's own systems from old to new. */
const inOrder = (own: System[]) => [...begin, ...own.sort((a, b) => a.created - b.created || (a.id < b.id ? -1 : 1))];

function set(next: Partial<State>) {
  const opened = next.opened ?? state.opened + (next.id === undefined || next.id === state.id ? 0 : 1);
  state = { ...state, ...next, opened };
  const { design, past, future } = current();
  state = { ...state, design, past, future };
  listeners.forEach(notify => notify());
}
const change = (next: Partial<System>) => set({ systems: state.systems.map(system => system.id === state.id ? { ...system, ...next } : system) });

/** False when storage does not take it. */
function write({ id, name, created, from, design, recovered }: System) {
  // `catalog` tells a design that included everything from one that left something out, after the catalog grows.
  const text = JSON.stringify({ name, created, from, design, catalog: list.length, recovered });
  try { localStorage.setItem(systemKey + id, text); } catch { return false; /* private mode or a full disk: keep working in memory */ }
  seen.set(id, text);
  if (recovered) settle();
  return true;
}

/** Stores a system, or none after one was deleted. When that worked there may be room again, so those not saved before are tried too. */
function save(system: System | null = current()) {
  const done = !system || write(system);
  const unsaved = state.systems.filter(({ id }) => id === system?.id ? !done : state.unsaved.includes(id)).map(({ id }) => id);
  const recovered = state.recovered.filter(id => id !== system?.id && state.systems.some(system => system.id === id));
  if (unsaved.join() !== state.unsaved.join() || recovered.length !== state.recovered.length) set({ unsaved, recovered });
  if (done && unsaved.length) retrying ??= setTimeout(retry, 500);
}
/** Later, since what another tab saved at the same time shows up here only after a while, 30 to 65 ms in Chromium. `sync` has to see it, or this would replace it. */
let retrying: ReturnType<typeof setTimeout> | undefined;
function retry() {
  retrying = undefined;
  sync();
  const unsaved = state.unsaved.filter(id => !write(state.systems.find(system => system.id === id)!));
  if (unsaved.length < state.unsaved.length) set({ unsaved });
}

/** The last news of each system, and where its work went that was not saved. A tab in the background waits with it until someone looks. */
const news = new Map<string, string>(), kept = new Map<string, string>();
let fading: ReturnType<typeof setTimeout>;
function announce() {
  clearTimeout(fading);
  if (document.hidden) return document.addEventListener("visibilitychange", announce, { once: true });
  set({ news: [...news].map(([id, text]) => text + (kept.get(id) ?? "")).join(" ") });
  fading = setTimeout(() => { news.clear(); kept.clear(); set({ news: "" }); }, 10_000); // time to read two or three sentences
}
function tell(id: string, text: string) { news.set(id, text); announce(); }

/** Kept per tab as well, so a reload stays on the system this tab had open. */
function saveView() {
  const { id, sel, mode, file, tsx, code, closed } = state, text = JSON.stringify({ active: id, sel, mode, file, tsx, code, closed });
  try { sessionStorage.setItem(viewKey, text); localStorage.setItem(viewKey, text); } catch { /* as above */ }
}

function parse(text: string | null | undefined) {
  try { return JSON.parse(text ?? "null"); } catch { return null; }
}

/** The texts stored under the keys that begin with `prefix`, by the rest of the key. Throws when storage is blocked. */
function stored(prefix: string) {
  const texts = new Map<string, string>();
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!;
    if (key.startsWith(prefix)) texts.set(key.slice(prefix.length), localStorage.getItem(key)!);
  }
  return texts;
}

const idsIn = (value: unknown): string[] => Array.isArray(value) ? value.filter(id => typeof id === "string") : [];

/** Null when any part of it can't be read. */
function readDesign(saved: { design?: Record<string, unknown>; catalog?: unknown } | null): Design | null {
  if (!saved?.design) return null;
  try {
    const { include, ...rest } = saved.design;
    return normalize(Array.isArray(include) && include.length === saved.catalog ? rest : saved.design);
  } catch { return null; }
}

/** Not in the record of the system: storage did not take it, or it comes from a recovery record. */
const pending = (id: string) => state.unsaved.includes(id) || state.recovered.includes(id);
/** The design in `storageKey`, as it was taken in. */
const isFirst = ({ design, name }: System) => design === firstDesign && name === firstName;
/** The copy that a recovery record becomes has the record's id, so all tabs make the same one. */
const copyId = (rid: string | undefined, texts: Map<string, string>) => rid && !texts.has(rid) && !state.systems.some(({ id }) => id === rid) ? rid : newId();
/** True when the work of this recovery record is in the stored record of a system that can be read. A copy with the record's id counts without `recovered` too, which older versions of the studio drop. */
function isStored(rid: string, texts: Map<string, string>) {
  if (readDesign(parse(texts.get(rid)))) return true;
  for (const text of texts.values()) if (text.includes(rid)) { const saved = parse(text); if (idsIn(saved?.recovered).includes(rid) && readDesign(saved)) return true; }
  return false;
}

/** Takes in what other tabs saved, and tells the reader. It runs before every change, so a change starts from the newest copy. Work that is not saved stays in this tab. Unreadable records stay as they are. */
function sync() {
  let texts: Map<string, string>;
  // Work with a recovery record that another tab saved. What this tab only shows from a record goes with the record too: it was saved, or deleted.
  const settled = new Set<string>(), replaced = new Set<string>();
  try {
    texts = stored(systemKey);
    for (const system of state.systems) {
      const { id } = system, rid = pending(id) && recordOf.get(system);
      if (!rid) continue;
      if (isStored(rid, texts)) settled.add(id);
      else if (state.recovered.includes(id) && localStorage.getItem(recoveryKey + rid) === null) { settled.add(id); if (texts.get(id) === seen.get(id)) replaced.add(id); }
    }
  } catch { return; }
  // A system storage never took lives on in this tab. One that was stored and is gone was deleted in another tab.
  const own = state.systems.filter(({ id }) => !isStarter(id) && !texts.has(id) && !settled.has(id) && (!seen.has(id) || pending(id)));
  for (const { id, name } of own) if (seen.delete(id)) tell(id, `“${name}” was deleted in another tab. It stays in this one, because its last changes are not saved.`);
  const still = (id: string) => !settled.has(id) && texts.get(id) === seen.get(id), unsaved = state.unsaved.filter(still), recovered = state.recovered.filter(still);
  let unreadable = damaged;
  for (const [id, text] of texts) {
    if (isStarter(id)) continue;
    const mine = state.systems.find(system => system.id === id);
    if (mine && seen.get(id) === text && !settled.has(id)) { own.push(mine); continue; }
    const saved = parse(text), design = readDesign(saved);
    // The other tab stored just what is here.
    if (mine && design && saved.name === mine.name && encode(design) === encode(mine.design)) {
      seen.set(id, text);
      // Its next save may not drop the ids that are there. Not a new object: nothing that shows has changed.
      const ids = new Set([...mine.recovered ?? [], ...idsIn(saved.recovered)]);
      if (ids.size) { mine.recovered = [...ids]; settle(); }
      own.push(mine);
      continue;
    }
    if (mine && pending(id) && !settled.has(id) && !isFirst(mine)) {
      const rid = recordOf.get(mine), copy = { ...mine, id: copyId(rid, texts), name: freeName(`${mine.name} copy`) };
      if (rid) recordOf.set(copy, rid);
      own.push(copy);
      (state.recovered.includes(id) ? recovered : unsaved).push(copy.id);
      kept.set(id, `${kept.get(id) ?? ""} What was not saved here is in “${copy.name}”.`);
    }
    if (!design) { unreadable++; continue; }
    // A starter stored when they were still editable. Untouched, it is the one in the code; changed, it is the reader's own.
    const starter = starters.find(({ was }) => was === id);
    let name = typeof saved.name === "string" && saved.name.trim() || "Untitled";
    if (starter && starter.name === name) {
      if (encode(design) === encode(starter.design())) continue;
      name += " copy";
    }
    seen.set(id, text);
    const from = starters.find(({ id }) => id === saved.from) ?? (saved.name === starter?.name ? starter : undefined);
    const held = idsIn(saved.recovered);
    own.push({ id, name, created: Number(saved.created) || 0, from: from?.id, recovered: held.length ? held : undefined, design, past: [], future: [] });
  }
  const systems = inOrder(own);
  if (unreadable === state.unreadable && systems.length === state.systems.length && systems.every((system, i) => system === state.systems[i]) && unsaved.join() === state.unsaved.join() && recovered.join() === state.recovered.join()) return;
  gesture = { key: "", at: 0 };
  const before = state;
  set({ systems, unreadable, unsaved, recovered, id: (systems.find(({ id }) => id === state.id) ?? own[0] ?? first).id });
  for (const system of before.systems) {
    const { id, name, past, future } = system, now = systems.find(other => other.id === id), open = id === before.id, copy = kept.has(id);
    if (now === system) continue;
    if (replaced.has(id)) { if (now || open) tell(id, `The recovered work on “${name}” was replaced or deleted in another tab. ${now ? "It is here as it was last saved." : "Another system is open here now."}`); }
    else if (now) { if (open || copy || past.length || future.length) tell(id, `“${name}” was changed in another tab. This tab has that version now, and its undo history starts over.`); }
    else if (open || copy) tell(id, `“${name}” was ${texts.has(id) ? "changed in another tab, and this one can't read it" : "deleted in another tab"}.${open ? " Another system is open here now." : ""}`);
  }
}

/** The page goes away, maybe to come back. What is not saved gets a recovery record. The systems stay as they are: another tab may be saving one right now, and nothing would show it here. */
function leave() {
  for (const id of state.unsaved) {
    const system = state.systems.find(system => system.id === id)!, { name, created, from, design, recovered = [] } = system, before = recordOf.get(system), rid = newId();
    if (isFirst(system)) continue;
    try {
      if (before && localStorage.getItem(recoveryKey + before) !== null) continue; // left before, and nothing changed since
      localStorage.setItem(recoveryKey + rid, JSON.stringify({ system: id, base: seen.get(id) ?? null, at: Date.now(), name, created, from, design, catalog: list.length, recovered }));
    } catch { continue; /* no room for this one, maybe for the next */ }
    const left = { ...system, recovered: [...recovered, rid] };
    recordOf.set(left, rid);
    known.add(rid);
    set({ systems: state.systems.map(system => system.id === id ? left : system) });
  }
}

/** Looks at the recovery records a while later, when what another tab wrote at the same moment shows up here too. Each call starts that time over, so two looks are never closer than that. */
let settling: ReturnType<typeof setTimeout> | undefined;
/** The records whose work the last look found stored. Another tab may have stored it only just before that, so they go when the next look finds it too. */
let found = new Set<string>();
function settle() {
  clearTimeout(settling);
  settling = setTimeout(() => { sync(); recover(); }, 500);
}

/**
 * Shows the work in the recovery records, and writes to no system: it goes on top of its own when that is still what the work started from, else into a separate copy.
 * It can stop at any point and start over, in any number of tabs. Looks after the first one remove the records that are done, and show work again that another tab wrote over at the same moment.
 */
function recover(loading = false) {
  let texts: Map<string, string>, unrecoverable = 0;
  const records: { rid: string; saved: Record<string, unknown>; design: Design; held: string[] }[] = [];
  try {
    texts = stored(systemKey);
    for (const [rid, text] of stored(recoveryKey)) {
      const saved = parse(text), design = readDesign(saved);
      if (design && typeof saved.system === "string" && !isStarter(rid)) records.push({ rid, saved, design, held: idsIn(saved.recovered) }); else unrecoverable++;
    }
  } catch { return; }
  records.sort((a, b) => Number(a.saved.at) - Number(b.saved.at) || (a.rid < b.rid ? -1 : 1));
  const before = found, work = records.map(({ saved, design }) => JSON.stringify([saved.system, saved.name, encode(design)]));
  found = new Set();
  // Those that a later record names, which has gone on from their work. They replace none themselves, so of records that name each other one always stays.
  const gone = new Set<string>();
  let removed = false;
  for (const [i, { rid, saved, design, held }] of records.entries()) {
    const system = String(saved.system), text = texts.get(system), there = parse(text), stays = readDesign(there);
    const name = typeof saved.name === "string" && saved.name.trim() || "Untitled";
    // In a system, or the system is just the same, or a later recovery record went on from it.
    const isSaved = isStored(rid, texts) || stays && there.name === name && encode(stays) === encode(design);
    if (!isSaved && records.some(other => !gone.has(other.rid) && !held.includes(other.rid) && other.held.includes(rid))) gone.add(rid);
    if (isSaved || gone.has(rid)) {
      known.add(rid);
      if (before.has(rid)) try { localStorage.removeItem(recoveryKey + rid); removed = true; } catch { /* next time */ }
      else { found.add(rid); settle(); }
      continue;
    }
    if (!loading && !known.has(rid) || state.systems.some(({ recovered }) => recovered?.includes(rid))) continue;
    const mine = state.systems.find(({ id }) => id === system), onTop = !isStarter(system) && !pending(system) && (mine ? text === saved.base : text === undefined);
    // Another page may have left the same work. It is shown once, and both records count as saved with it. Until then both stay: the other page may go on from its own.
    const same = records.filter((_, j) => j !== i && work[j] === work[i]).flatMap(other => [...other.held, other.rid]);
    const next: System = {
      id: onTop ? system : copyId(rid, texts), name: onTop ? freeName(name, system) : freeName(`${name} copy`), created: Number(saved.created) || 0, from: starters.find(({ id }) => id === saved.from)?.id,
      recovered: [...new Set([...same, ...held, rid])], design, past: onTop && mine && encode(mine.design) !== encode(design) ? [mine.design] : [], future: [], // undo goes back to what is saved
    };
    recordOf.set(next, rid);
    known.add(rid);
    set({ systems: inOrder([...state.systems.slice(begin.length).filter(({ id }) => id !== next.id), next]), recovered: [...state.recovered, next.id] });
  }
  if (removed) sync(); // a tab gets no event for what it does itself, and may still show one of them
  if (unrecoverable > state.unrecoverable) tell(recoveryKey, unrecoverableNote(unrecoverable));
  if (unrecoverable !== state.unrecoverable) set({ unrecoverable });
}
export const unrecoverableNote = (count: number) => `${count === 1 ? "1 record" : `${count} records`} of work that was not saved can't be read. Nothing was deleted.`;

/** Saves what was recovered, when the reader asks for it. False when storage did not take all of it, or there is none any more. */
export function saveRecovered() {
  sync();
  const ids = state.recovered;
  for (const id of ids) save(state.systems.find(system => system.id === id));
  return ids.length > 0 && !ids.some(id => state.unsaved.includes(id));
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
    const text = localStorage.getItem(storageKey);
    old = parse(text);
    firstDesign = readDesign(old);
    if (text !== null && !firstDesign) damaged = 1;
    view = parse(sessionStorage.getItem(viewKey)) ?? parse(localStorage.getItem(viewKey)) ?? old;
  } catch { /* storage is blocked */ }
  const known = (id: unknown) => typeof id === "string" && (byId.has(id) || isFoundation(id));
  state = {
    ...state,
    sel: known(view?.sel) ? view.sel : initial.sel,
    mode: ["light", "dark", "both"].includes(view?.mode) ? view.mode : initial.mode,
    file: ["css", "tokens", "tsx", "tailwind", "json", "dtcg"].includes(view?.file) ? view.file : initial.file,
    tsx: byId.has(view?.tsx) ? view.tsx : initial.tsx,
    // A view saved before there were components has none, and its TSX output is the component.
    code: view?.code === "usage" ? "usage" : initial.code,
    closed: Array.isArray(view?.closed) ? sections.filter(name => view.closed.includes(name)) : [],
  };
  sync();
  recover(true);
  const active = view?.active, find = (id: unknown) => state.systems.find(system => system.id === id);
  const taken = firstDesign && takeIn(firstDesign);
  const open = find(active) ?? find(starters.find(({ was }) => was === active)?.id) ?? taken ?? state.systems[begin.length] ?? first;
  set({ id: open.id });
  addEventListener("storage", ({ key }) => { if (key === null || key.startsWith(systemKey) || key.startsWith(recoveryKey)) sync(); });
  addEventListener("pageshow", () => sync());
  addEventListener("pagehide", leave);
}

/** The design from before there were several becomes a system, once per browser and only when no other was saved since. Recovered work that was never saved does not count, unless it is a change to this very design: only that was created at 0. */
function takeIn(design: Design) {
  try {
    if (localStorage.getItem(startersKey)) return;
    let system: System | undefined;
    const own = state.systems.slice(begin.length), changed = own.some(({ id, created }) => state.recovered.includes(id) && !created);
    if (!changed && own.every(({ id }) => state.recovered.includes(id) && !seen.has(id))) {
      system = { id: localStorage.getItem(systemKey + "first") === null && !own.some(({ id }) => id === "first") ? "first" : newId(), name: firstName, created: 0, design, past: [], future: [] };
      set({ systems: inOrder([...own, system]) });
      save(system);
    }
    if (!state.unsaved.length && !changed) localStorage.setItem(startersKey, "1");
    return system;
  } catch { /* storage is blocked, so there was no design to read either */ }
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

/** Change the open system. A starter stays as it is: the change goes to a new copy, which opens. Changes with the same key in quick succession, like a slider drag, are one undo step. */
export function edit(apply: (design: Design) => void, key = "") {
  if (!ready()) return;
  const design = structuredClone(state.design);
  apply(design);
  if (isStarter(state.id)) {
    if (JSON.stringify(design) === JSON.stringify(state.design)) return;
    const from = current().name, copied = { name: addSystem(`${from} copy`, state.design, state.id, state.opened), from };
    set({ copied });
    setTimeout(() => { if (state.copied === copied) set({ copied: null }); }, 5000);
  }
  const now = Date.now(), same = key !== "" && gesture.key === key && now - gesture.at < 800;
  gesture = { key, at: now };
  change({ design, future: [], past: same ? state.past : [...state.past, state.design].slice(-100) });
  save();
}

export const copiedNote = (copied: State["copied"]) => copied && `Created “${copied.name}”. ${copied.from} stays as it was.`;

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

function activate(id: string, systems = state.systems, opened?: number) {
  gesture = { key: "", at: 0 };
  set({ systems, id, opened });
  saveView();
}

export function openSystem(id: string) {
  sync();
  if (state.systems.some(system => system.id === id)) activate(id);
}

/** The wanted name, with a number when another system has it. `id` is the system that gets it, so its own name is free. */
function freeName(wanted: string, id?: string) {
  let name = wanted;
  for (let n = 2; state.systems.some(system => system.id !== id && system.name === name); n++) name = `${wanted} ${n}`;
  return name;
}

/** Adds a system and opens it. `from` is the starter "Reset all" takes it back to. Returns its name, which gets a number when the wanted one is taken. Only `edit` passes `opened`. */
export function addSystem(asked?: string, design = create(), from?: string, opened?: number) {
  sync();
  const name = freeName(asked ?? names.find(name => !state.systems.some(system => system.name === name)) ?? names[0]);
  const system = { id: newId(), name, created: Date.now(), from, design: structuredClone(design), past: [], future: [] };
  activate(system.id, [...state.systems, system], opened);
  save();
  return name;
}

/** A copy of the open system. */
export function duplicateSystem() {
  const { id, name, from, design } = current();
  return addSystem(`${name} copy`, design, isStarter(id) ? id : from);
}

/** A taken name gets a number, as in `addSystem`. */
export function renameSystem(wanted: string) {
  if (!ready() || isStarter(state.id)) return;
  const name = freeName(wanted, state.id);
  if (name === current().name) return;
  change({ name });
  save();
}

/** Deletes the open system and opens its neighbor, or a starter when it was the last one. */
export function deleteSystem() {
  if (!ready() || isStarter(state.id)) return;
  const { id, from, created, recovered = [] } = current(), own = state.systems.slice(begin.length), at = own.findIndex(system => system.id === id), left = own.filter(system => system.id !== id);
  // The system first: when the browser stops in between, the work comes back instead of being lost.
  try { for (const key of [systemKey + id, ...recovered.map(rid => recoveryKey + rid)]) localStorage.removeItem(key); } catch { /* storage is blocked, so it was never stored */ }
  // Only the design in `storageKey` has no time. It may not have been marked as taken in yet.
  if (firstDesign && !created) try { localStorage.setItem(startersKey, "1"); } catch { /* as above */ }
  seen.delete(id);
  activate((left[Math.max(0, at - 1)] ?? begin.find(starter => starter.id === from) ?? first).id, [...begin, ...left]);
  save(null);
}

export const replaceDesign = (design: Design) => edit(current => { Object.assign(current, design); });
/** A copy of a starter goes back to that starter, any other system to the defaults. */
export const resetDesign = () => replaceDesign((starters.find(({ id }) => id === current().from)?.design ?? create)());
export const setBrandColor = (color: string) => edit(design => { design.foundation.color.source = color; }, "brand");

/** Throws when the open system is none that the agent means, before anything is read or changed. */
function onlyIn(meant: string[]) {
  if (!meant.includes(state.id)) throw new Error(`Nothing was changed: “${current().name}” is open in the studio now, and it is not the design system you read. Ask the user which one they mean, or read this one with get_design, then ask again.`);
}

/** The open system as it is right now, for an agent. */
export function openedSystem(meant?: string[]) {
  sync();
  if (meant) onlyIn(meant);
  const { id, name, design } = current();
  return { id, name, design, unsaved: state.unsaved.includes(id) };
}

/** An agent's changes to the open system: one undo step, and like any edit a starter gets a copy. Shows a component it changed, unless a field or popup that would go away is in use. Throws when a change is not valid, or another system is open than those `meant`. CLI 0.5.0 does not say which it means. */
export function patchSystem(changes: unknown, meant?: string[]) {
  const same = ready();
  if (meant) onlyIn(meant);
  else if (!same) throw new Error("the open system was deleted in another tab, and another one is open now");
  const { design, changed } = patch(state.design, changes);
  if (!changed.length) return changed;
  gesture = { key: "", at: 0 };
  replaceDesign(design);
  const touched = Object.keys((changes as { components?: object }).components ?? {});
  const typing = document.activeElement?.matches(":is([data-panel], [data-variant-name]) :is(input, select, textarea), [data-base-ui-portal] *");
  if (touched.length && !touched.includes(state.sel) && !typing) show({ sel: touched[0] });
  return changed;
}

/** The system each pick became. A link opened in another tab leaves the landing page as it is, so the same pick can come again. */
const taken = new WeakMap<object, string>();

/** Takes what was tried on the landing page to the studio, as one system per `pick` object. Without a pick, or when its system was deleted, the studio opens where it was. */
export function startWith(pick: { id: string; color?: string } | null, sel?: string) {
  if (!loaded) load();
  if (pick) {
    const before = taken.get(pick);
    openSystem(before ?? pick.id);
    if (!before && pick.color) setBrandColor(pick.color);
    if (!before) taken.set(pick, state.id);
  }
  if (sel) show({ sel });
}
