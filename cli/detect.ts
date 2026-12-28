/** What a project uses: versions of packages and the package manager. It only reads, runs nothing, and says "unknown" where the files do not tell. */
import { closeSync, existsSync, openSync, readSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, sep } from "node:path";

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
/** The value under these keys, own ones only. */
const at = (value: unknown, ...keys: string[]) => keys.reduce<unknown>((v, key) => (isRecord(v) && Object.hasOwn(v, key) ? v[key] : undefined), value);

/** The start of a file, or nothing when it is missing, unreadable or no file. What is longer than any real one is cut, and then does not parse. */
function peek(path: string) {
  try {
    const found = statSync(path);
    if (!found.isFile()) return "";
    const file = openSync(path, "r"), text = Buffer.alloc(Math.min(found.size, 1_000_000));
    try { return text.toString("utf8", 0, readSync(file, text, 0, text.length, 0)).replace(/^\uFEFF/, ""); } finally { closeSync(file); }
  } catch { return ""; }
}
function manifest(folder: string): unknown {
  try { return JSON.parse(peek(join(folder, "package.json"))); } catch { return undefined; }
}

const holds = (folder: string, path: string) => { const rel = relative(folder, path); return !(rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)); };
const isWorkspace = (folder: string) => {
  const workspaces = at(manifest(folder), "workspaces");
  return Array.isArray(workspaces) || Array.isArray(at(workspaces, "packages")) || existsSync(join(folder, "pnpm-workspace.yaml"));
};

/**
 * The project's folder and those above it, nearest first, up to the root of its workspace or repository. Without such a root, only its own.
 * The home folder and what is above it say nothing of a project inside: a lockfile there belongs to something else.
 */
export function around(project: string) {
  const folders: string[] = [];
  let home = "";
  try { home = realpathSync.native(homedir()); } catch { /* no home folder */ }
  for (let folder = project; ; folder = dirname(folder)) {
    if (folder !== project && (dirname(folder) === folder || home && holds(folder, home))) return [project];
    folders.push(folder);
    if (isWorkspace(folder) || existsSync(join(folder, ".git"))) return folders;
    if (dirname(folder) === folder) return [project];
  }
}

/* ---------- versions ---------- */
/** The last number is 0 for a prerelease, which comes before its release. */
type Version = [major: number, minor: number, patch: number, release: number];
/** From `min` up to, but without, `end`. */
type Span = { min: Version; end: Version };
const first: Version = [0, 0, 0, 0], last: Version = [Infinity, 0, 0, 0];
const compare = (a: Version, b: Version) => { const i = a.findIndex((n, i) => n !== b[i]); return i < 0 ? 0 : a[i] - b[i]; };

function comparator(text: string): Span | null {
  const found = /^(>=|<=|>|<|=|\^|~>?)?v?(\d+|[xX*])(?:\.(\d+|[xX*])(?:\.(\d+|[xX*])(-[\w.-]+)?(?:\+[\w.-]+)?)?)?$/.exec(text);
  if (!found) return null;
  const [, sign = "=", ...parts] = found, [major, minor, patch] = parts.slice(0, 3).map(part => (/^\d/.test(part ?? "") ? Number(part) : undefined));
  if (major === undefined) return { min: first, end: last };
  const min: Version = [major, minor ?? 0, patch ?? 0, parts[3] ? 0 : 1];
  const next: Version = minor === undefined ? [major + 1, 0, 0, 0] : patch === undefined ? [major, minor + 1, 0, 0] : [major, minor, patch, min[3] + 1];
  if (sign === ">=") return { min, end: last };
  if (sign === ">") return { min: next, end: last };
  if (sign === "<") return { min: first, end: [min[0], min[1], min[2], 0] };
  if (sign === "<=") return { min: first, end: next };
  if (sign === "=") return { min, end: next };
  if (minor === undefined || sign === "^" && major > 0) return { min, end: [major + 1, 0, 0, 0] };
  return { min, end: sign !== "^" || minor > 0 || patch === undefined ? [major, minor + 1, 0, 0] : [0, 0, patch + 1, 0] };
}

/** The versions a range allows, or null when it is not a range: a tag, a repository, a file. */
export function spans(range: string): Span[] | null {
  if (range.length > 200) return null;
  const all: Span[] = [];
  for (const part of range.split("||")) {
    const text = part.trim().replace(/([<>=^~])\s+/g, "$1") || "*";
    let min = first, end = last;
    for (const word of text.split(/\s+/)) {
      const span = comparator(word);
      if (!span) return null;
      if (compare(span.min, min) > 0) min = span.min;
      if (compare(span.end, end) < 0) end = span.end;
    }
    if (compare(min, end) < 0) all.push({ min, end });
  }
  return all.length ? all : null;
}

/**
 * A value in the plain block style in which package managers write their YAML. Anchors, flow style and the like are not found.
 * It compares keys and builds no object from them.
 */
function yaml(text: string, wanted: string[]) {
  const open: { indent: number; key: string }[] = [];
  for (const line of text.split(/\r?\n/)) {
    const found = /^( *)(?:"([^"]+)"|'([^']+)'|([^\s"'#:]+)) *:(?:\s(.*))?$/.exec(line);
    if (!found) continue;
    const [, { length: indent }, double, single, bare, rest = ""] = found;
    while (open.length && open[open.length - 1].indent >= indent) open.pop();
    open.push({ indent, key: double ?? single ?? bare });
    if (open.length !== wanted.length || open.some(({ key }, i) => key !== wanted[i])) continue;
    const value = rest.trim(), quoted = /^"([^"]*)"|^'([^']*)'/.exec(value);
    return quoted ? quoted[1] ?? quoted[2] : value.split(" #")[0].trim();
  }
}

/** The range behind `catalog:` or `catalog:name`: pnpm and Yarn keep it in YAML, Bun in package.json. */
export function inCatalog(folders: string[], catalog: string, name: string) {
  const places = !catalog || catalog === "default" ? [["catalog", name], ["catalogs", "default", name]] : [["catalogs", catalog, name]];
  for (const folder of folders) for (const keys of places) {
    const found = yaml(peek(join(folder, "pnpm-workspace.yaml")), keys) ?? yaml(peek(join(folder, ".yarnrc.yml")), keys) ?? at(manifest(folder), ...keys) ?? at(manifest(folder), "workspaces", ...keys);
    if (typeof found === "string") return found;
  }
}

/** `text` is the installed version, or what package.json asks for; `spans` what that can be, or null when it does not tell. */
export type Found = { text: string; installed: boolean; catalog: boolean; spans: Span[] | null };
/** The version of a package that package.json lists as `listed`: the installed one, where Node.js would find it, else the range. */
export function versionOf(folders: string[], name: string, listed: string): Found {
  const catalog = listed.startsWith("catalog:");
  for (const folder of folders) {
    const version = at(manifest(join(folder, "node_modules", name)), "version");
    if (typeof version === "string" && /^\d+\.\d+\.\d+(?:[-+]|$)/.test(version)) return { text: version, installed: true, catalog, spans: spans(version) };
  }
  const text = (catalog ? inCatalog(folders, listed.slice(8).trim(), name) : undefined) ?? listed;
  // "workspace:*" names a package of the repository and no version. An alias to another package has versions of its own.
  const range = text.replace(/^workspace:(?![*^~]?$)/, "").replace(`npm:${name}@`, "");
  return { text, installed: false, catalog, spans: range ? spans(range) : null };
}

/** Versions of packages this CLI is built and tested with, by name. scripts/build-cli.mjs takes them from the repository's package.json. */
export type Tested = Record<string, string>;
/** A range for the install command. The quotes are for shells to which ^ means something. */
const wanted = (tested: Tested, name: string) => (tested[name] ? `"${name}@^${tested[name]}"` : name);
export const guidance = (version: string) => `Tested with ${version}: use that or a later ${version.split(".")[0]}.x`;

export function judge(tested: string | undefined, found: Span[] | null): "fine" | "older" | "incompatible" | "newer" | "unknown" {
  if (!tested) return "fine";
  if (!found) return "unknown";
  const need = spans(tested)![0].min, top: Version = [need[0] + 1, 0, 0, 0];
  if (found.every(({ min, end }) => compare(min, need) >= 0 && compare(end, top) <= 0)) return "fine";
  // An older version of the same major may work, nobody checked. An older major has another API, as TanStack Table 8 has.
  if (found.every(({ end }) => compare(end, [need[0], 0, 0, 0]) <= 0)) return "incompatible";
  if (found.every(({ end }) => compare(end, need) <= 0)) return "older";
  return found.every(({ min }) => compare(min, top) >= 0) ? "newer" : "unknown";
}

/** Whether a range lets in a version below the tested one. `judge` calls such a range unknown when it also lets in a good one, as ^1.0.0 does. */
export const allowsOlder = (tested: string, range: string) => !!spans(range)?.some(({ min }) => compare(min, spans(tested)![0].min) < 0);

/** Whether this is Tailwind CSS 4. A tag such as "latest" and an open range such as ">=4" mean the current version, which is 4. An insiders build is numbered 0.0.0. */
export function isTailwind4({ text, spans: found }: Found): "yes" | "no" | "assumed" | "unknown" {
  if (!found || text.startsWith("0.0.0-")) return text === "latest" ? "assumed" : "unknown";
  if (found.every(({ min }) => min[0] === 4)) return "yes";
  return found.every(({ end }) => compare(end, [4, 0, 0, 0]) <= 0) ? "no" : "unknown";
}

/** The packages these source texts import, apart from React itself: a project for React components has it, in a version of its choice. */
export function packagesIn(texts: string[]) {
  const names = texts.flatMap(text => [...text.matchAll(/\b(?:from|import)\s*\(?\s*["']((?:@[\w.-]+\/)?[\w-][\w.-]*)(?:\/[^"']*)?["']/g)].map(([, name]) => name));
  return [...new Set(names)].filter(name => name !== "react" && name !== "react-dom");
}

/* ---------- package manager ---------- */
const lockfiles = [["pnpm-lock.yaml", "pnpm"], ["pnpm-workspace.yaml", "pnpm"], ["yarn.lock", "yarn"], ["bun.lock", "bun"], ["bun.lockb", "bun"], ["package-lock.json", "npm"]];
/** The nearest folder that names a package manager decides, and in it `packageManager` before a lockfile. The command is for the project's folder. */
export function installCommand(folders: string[], packages: string[], tested: Tested) {
  let manager = "npm", version = "";
  for (const folder of folders) {
    const field = /^(npm|pnpm|yarn|bun)@(\d+)/.exec(String(at(manifest(folder), "packageManager") ?? "")), lock = lockfiles.find(([file]) => existsSync(join(folder, file)));
    if (!field && !lock) continue;
    [manager, version] = field ? field.slice(1) : [lock![1], lock![1] === "yarn" && /^# yarn lockfile v1$/m.test(peek(join(folder, "yarn.lock")).slice(0, 500)) ? "1" : ""];
    break;
  }
  // pnpm and Yarn 1 refuse to add a package to the root of a workspace without a flag that says it is meant.
  const root = isWorkspace(folders[0]) ? manager === "pnpm" && existsSync(join(folders[0], "pnpm-workspace.yaml")) ? " -w" : manager === "yarn" && version === "1" ? " -W" : "" : "";
  return `${manager} ${manager === "npm" ? "install" : "add"}${root} ${packages.map(name => wanted(tested, name)).join(" ")}`;
}
