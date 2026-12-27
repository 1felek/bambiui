/** Reads the import and export lines of component sources. It never runs them, and uses no DOM, Node.js or React. */

/** Texts by path below components/, always with "/": "button.tsx", "cx.ts", "examples/button.tsx". */
export type Sources = Readonly<Record<string, string>>;

/** Without comments and template strings, whose lines could look like imports or exports. */
const code = (text: string) => text.replace(/^\uFEFF/, "").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`/g, (part) => (part[0] === "/" ? " " : part[0] === "`" ? "``" : part));

/** `import a, { b as c } from "x"`, `import * as a from "x"`, `import "x"` and the same with `export`: default name, `*`, names in braces, "x". */
const from = /^(?:import|export)\b\s*(?:type\b\s*)?(?:(?:([\w$]+)\s*(?:,\s*)?)?(?:(\*)(?:\s*as\s+[\w$]+)?\s*|\{([^}]*)\}\s*)?from\s*)?["']([^"'\n]+)["']/gm;

/** The names in braces: what the other file calls them, or what they are called here. */
const listed = (braces: string, side: "there" | "here") => braces.split(",").map((item) => item.trim().replace(/^type\s+(?!as\s)/, "").split(/\s+as\s+/)).map((names) => names[side === "there" ? 0 : names.length - 1]).filter(Boolean);

const specifiers = (text: string) => [...code(text).matchAll(from)].map(([, first, all, braces = "", specifier]) => ({ specifier, names: [...(first ? ["default"] : []), ...(all ? ["*"] : []), ...listed(braces, "there")] }));

function read(sources: Sources, path: string) {
  if (!Object.hasOwn(sources, path)) throw new Error(`${path} is not one of the component sources`);
  return sources[path];
}

function locate(sources: Sources, path: string, specifier: string) {
  const parts = path.split("/").slice(0, -1);
  for (const part of specifier.split("/")) {
    if (part === "..") { if (parts.pop() === undefined) throw new Error(`${path} imports ${specifier}, which is outside the components`); }
    else if (part !== ".") parts.push(part);
  }
  const found = ["", ".tsx", ".ts"].map((ending) => parts.join("/") + ending).find((name) => Object.hasOwn(sources, name));
  if (!found) throw new Error(`${path} imports ${specifier}, which is not one of the component sources`);
  return found;
}

/** Relative imports and re-exports of one file, resolved to a path, with the names taken. The name is "*" for all of them (`import * as x`, `export *`). */
export function importsOf(sources: Sources, path: string): { path: string; names: string[] }[] {
  const found = new Map<string, Set<string>>();
  for (const { specifier, names } of specifiers(read(sources, path))) {
    if (!/^\.\.?(\/|$)/.test(specifier)) continue;
    const target = locate(sources, path, specifier), all = found.get(target) ?? new Set();
    names.forEach((name) => all.add(name));
    found.set(target, all);
  }
  return [...found].map(([target, names]) => ({ path: target, names: [...names] }));
}

/** The paths and all they import by relative path, dependencies first, each once. Throws on an unknown path and on a cycle. */
export function closure(sources: Sources, paths: readonly string[]): string[] {
  const done = new Set<string>();
  const add = (path: string, above: string[]) => {
    if (done.has(path)) return;
    if (above.includes(path)) throw new Error(`Component sources import each other: ${[...above.slice(above.indexOf(path)), path].join(" → ")}`);
    for (const { path: next } of importsOf(sources, path)) add(next, [...above, path]);
    done.add(path);
  };
  for (const path of paths) add(path, []);
  return [...done];
}

/** Package names that exactly these files import, sorted: "@base-ui/react", "react". */
export function packages(sources: Sources, paths: readonly string[]): string[] {
  const names = paths.flatMap((path) => specifiers(read(sources, path))).filter(({ specifier }) => !specifier.startsWith("."));
  return [...new Set(names.map(({ specifier }) => specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/")))].sort();
}

/**
 * Exported names, types included, or null when they cannot be known (`export *`). Also for a user's file.
 * It reads lines that begin with `export`. An export written in another way is not in the list, so it counts as missing.
 */
export function exportsOf(text: string): string[] | null {
  const names = new Set<string>();
  for (const [, rest] of code(text).matchAll(/^export\b\s*([^\n]*(?:\n(?!export\b)[^\n]*)*)/gm)) {
    const braces = /^(?:type\s*)?\{([^}]*)\}/.exec(rest);
    const name = /^default\b/.test(rest) ? "default" : (/^\*\s*as\s+([\w$]+)/.exec(rest) ?? /^(?:(?:declare|abstract|async)\s+)*(?:const\s+enum|function\s*\*|const|let|var|function|class|enum|interface|namespace|type)\s*(?<=[\s*])([\w$]+)/.exec(rest))?.[1];
    if (!braces && !name) return null;
    for (const one of braces ? listed(braces[1], "here") : [name!]) names.add(one);
  }
  return [...names];
}
