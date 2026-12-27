/** Reading, locking and replacing the files of a project. Each file is replaced whole, by a rename, and one run at a time writes. */
import { randomBytes } from "node:crypto";
import { accessSync, chmodSync, closeSync, constants, existsSync, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, rmdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setImmediate as turn, setTimeout as sleep } from "node:timers/promises";

/** A problem the person can fix. Its message is all they see. */
export class CliError extends Error {}

// Control characters, line separators and direction marks, with which a path could forge or hide a line in the terminal.
export const unsafe = /[\p{Cc}\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/gu;
export const visible = (path: string) => path.replace(unsafe, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
/** For everything that is printed: only the line breaks stay. A break inside a name or a message of someone else has to go through `visible` first. */
export const printable = (text: string) => text.split("\n").map(visible).join("\n");

/** Whether two texts differ in more than a byte order mark and Windows line endings, which editors and Git add. */
export const sameText = (a: string, b: string) => plainText(a) === plainText(b);
export const plainText = (text: string) => text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");

const codeOf = (error: unknown) => (error as NodeJS.ErrnoException)?.code ?? "";
/** "EACCES: permission denied, open '/a/b'" becomes "permission denied (EACCES)". The caller names the path. */
export function reason(error: unknown) {
  const { message } = error as Error, found = /^([A-Z0-9_]+): ([^,]+)/.exec(message);
  return visible(found ? `${found[2]} (${found[1]})` : message);
}
/** One line for an error of the file system that nothing else explained, or null when it is something else. */
export const systemError = (error: unknown) => (error instanceof Error && "syscall" in error ? visible(error.message) : null);

const windows = process.platform === "win32";
/** Windows refuses a file for a moment while another program, such as a virus scanner, has it open or it is being removed. */
const busy = (error: unknown) => windows && ["EPERM", "EACCES", "EBUSY"].includes(codeOf(error));
function patiently<T>(work: () => T): T {
  for (let left = 20; ; left--) {
    try { return work(); } catch (error) { if (!left || !busy(error)) throw error; }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
  }
}

/** The text of a file, or an error with its name. Anything but a file, such as a pipe, could block the run. */
export function readText(path: string, name: string) {
  try {
    if (!statSync(path).isFile()) throw new Error("it is not a file");
    return patiently(() => readFileSync(path, "utf8"));
  } catch (error) { throw new CliError(`${name} cannot be read: ${reason(error)}.`); }
}

/* ---------- lock ---------- */
export const lockName = "bambiui.json.lock";
/** How long a run waits for another one. */
const patience = 5_000;
/** After a run, this process leaves the lock free for longer than others wait between two tries. Else a busy server could keep them out. */
const pause = 80;
let released = -Infinity;

function heldBy(path: string) {
  try {
    const { mtimeMs, size } = lstatSync(path), minutes = Math.max(0, Math.round((Date.now() - mtimeMs) / 60_000));
    const id = lstatSync(path).isFile() && size < 200 ? /^\d+/.exec(readFileSync(path, "utf8"))?.[0] : undefined;
    return `It was made ${minutes < 1 ? "less than a minute" : minutes === 1 ? "a minute" : minutes < 120 ? `${minutes} minutes` : `${Math.round(minutes / 60)} hours`} ago by ${id ? `process ${id}` : "an unknown process"}.`;
  } catch { return "Its process is unknown."; }
}

/**
 * Runs `work` while no other run writes to the project in `folder`, which is its real path. `work` starts by reading what it changes.
 * A lock that a killed run left stays until a person deletes it: two runs that both removed it could both go on.
 * When `cancelled` aborts before the lock is taken, `work` never starts and no lock is made. After that it is finished, like after Ctrl+C.
 */
export async function hold<T>(folder: string, work: () => T | Promise<T>, cancelled?: AbortSignal): Promise<T> {
  const path = join(folder, lockName), mine = `${process.pid} ${randomBytes(12).toString("hex")}\n`, early = released + pause - performance.now();
  if (early > 0) await sleep(early);
  // While this run waits, Ctrl+C stops it at once. While it has the lock, that waits until the files are complete and the lock is gone.
  let held = false, stopped: NodeJS.Signals | undefined;
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
  const stop = (signal: NodeJS.Signals) => { stopped = signal; if (!held) leave(); };
  const leave = () => {
    for (const signal of signals) process.off(signal, stop);
    if (stopped) process.kill(process.pid, stopped);
  };
  for (const signal of signals) process.on(signal, stop);
  try {
    for (const until = Date.now() + patience; !held;) {
      cancelled?.throwIfAborted(); // nothing between here and the first step of `work` waits
      try { take(path, mine); held = true; } catch (error) {
        const there = codeOf(error) === "EEXIST";
        if (!there && !busy(error)) throw new CliError(`${lockName} cannot be written: ${reason(error)}. Nothing was written.`);
        if (Date.now() > until) {
          throw new CliError(there ? `Nothing was written: ${lockName} says that another bambiui run is writing to this project. ${heldBy(path)} If no bambiui is running here, delete that file and run the command again.`
            : `${lockName} cannot be written: ${reason(error)}. Nothing was written.`);
        }
        await sleep(20 + Math.random() * 40);
      }
    }
    try { return await work(); } finally {
      give(path, mine);
      released = performance.now();
      // `work` does not pause while it writes, so a signal from that time arrives only now.
      await turn();
      await turn();
    }
  } finally { leave(); }
}

/** Makes the lock, or throws and leaves none of its own. */
function take(path: string, mine: string) {
  // "wx" never opens what is there, a link included.
  const file = openSync(path, "wx");
  try {
    // A disk can report that it is full only when the file is closed.
    try { writeFileSync(file, mine); } finally { closeSync(file); }
  } catch (error) {
    try { patiently(() => rmSync(path, { force: true })); } catch { /* the error below matters more */ }
    // Not one of the codes that mean "try again": this lock was ours.
    throw new CliError(reason(error));
  }
}

/** Removes the lock if it is still this run's: someone may have deleted it, and another run may have its own by now. */
function give(path: string, mine: string) {
  try {
    if (patiently(() => readFileSync(path, "utf8")) === mine) patiently(() => rmSync(path));
  } catch (error) {
    // The files are complete, so this is no failure of the run.
    if (codeOf(error) !== "ENOENT") console.error(`${lockName} cannot be removed: ${reason(error)}. Delete it, or the next run stops at it.`);
  }
}

/* ---------- replace ---------- */
/** `real` is where the file is once links are followed, `name` what the person calls it, and `check` throws when that place has changed. */
/** `effect` is what a person has to know once the file is replaced. */
export type Change = { name: string; real: string; text: string; check: () => void; effect?: string };

/** What would stop a change, found before anything is written. A rename would replace a read-only file too. */
export function writable({ name, real }: Change) {
  const refuse = (why: string) => new CliError(`${name} cannot be written: ${why}. Nothing was written.`);
  let folder = dirname(real);
  try {
    if (existsSync(real)) {
      if (!statSync(real).isFile()) throw refuse("it is not a file");
      accessSync(real, constants.W_OK);
    }
    while (!existsSync(folder) && dirname(folder) !== folder) folder = dirname(folder);
    if (!statSync(folder).isDirectory()) throw refuse(`${visible(folder)} is not a folder`);
    accessSync(folder, constants.W_OK | constants.X_OK);
  } catch (error) { throw error instanceof CliError ? error : refuse(reason(error)); }
}

/**
 * Replaces the files in this order. All are written and flushed beside their targets first, so nearly every failure comes before the first rename and changes nothing.
 * `finish` says how to go on when a rename fails after another one: no call renames several files at once.
 */
export function replace(changes: Change[], finish: string) {
  const temporary: string[] = [], folders: string[] = [], done: Change[] = [];
  let name = "";
  try {
    const ready = changes.map(change => {
      ({ name } = change);
      const { real, text, check } = change, folder = dirname(real);
      check();
      for (let path = folder; !existsSync(path) && dirname(path) !== path; path = dirname(path)) folders.push(path);
      mkdirSync(folder, { recursive: true });
      check();
      const path = join(folder, `.bambiui-${randomBytes(6).toString("hex")}.tmp`), file = openSync(path, "wx");
      temporary.push(path);
      let mode;
      try {
        mode = fstatSync(file).mode;
        writeFileSync(file, text);
        fsyncSync(file);
      } finally { closeSync(file); }
      const kept = existsSync(real) ? statSync(real).mode : mode;
      if (kept !== mode) chmodSync(path, kept & 0o7777);
      return { ...change, path };
    });
    for (const change of ready) {
      ({ name } = change);
      change.check();
      patiently(() => renameSync(change.path, change.real));
      done.push(change);
    }
  } catch (error) {
    for (const path of temporary) try { rmSync(path, { force: true }); } catch { /* the next run is not stopped by it */ }
    // The innermost first: only an empty folder can be removed.
    for (const path of folders.sort((a, b) => b.length - a.length)) try { rmdirSync(path); } catch { /* in use, by a file that was changed or by someone else */ }
    const problem = error instanceof CliError ? error.message : `${name} cannot be written: ${reason(error)}.`;
    throw new CliError(`${problem} ${done.length ? `Already changed: ${done.map(one => one.name).join(", ")}. ${done.flatMap(({ effect }) => (effect ? [`${effect} `] : [])).join("")}${finish}` : "Nothing was written."}`);
  }
}
