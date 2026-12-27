/** Reads the import and export lines of component sources. It never runs them, and uses no DOM, Node.js or React. */

/** Texts by path below components/, always with "/": "button.tsx", "cx.ts", "examples/button.tsx". */
export type Sources = Readonly<Record<string, string>>;

const word = "[\\p{ID_Start}$_][\\p{ID_Continue}$]*";

/** Without comments and template strings, whose lines could look like imports or exports. */
const code = (text: string) => text.replace(/^\uFEFF/, "").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`/g, (part) => (part[0] === "/" ? " " : part[0] !== "`" ? part : nested(part) ? "`" : "``"));
/** A template string that ends inside its own `${`, because another one begins there. */
const nested = (template: string) => template.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, "").includes("${");

/** `import a, { b as c } from "x"`, `import * as a from "x"`, `import "x"` and the same with `export`: default name, `*`, names in braces, "x". */
const from = new RegExp(`^(?:import|export)\\b\\s*(?:type\\b\\s*)?(?:(?:(${word})\\s*(?:,\\s*)?)?(?:(\\*)(?:\\s*as\\s+${word})?\\s*|\\{([^}]*)\\}\\s*)?from\\s*)?["']([^"'\\n]+)["']`, "gmu");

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

/** The code outside all brackets, with empty strings and a number in place of what each pair holds, or null when they do not match. */
function outline(text: string) {
  const plain = code(text), closing: string[] = [], inside: string[] = [];
  let flat = "";
  if (/`|\*\//.test(plain.replaceAll("``", ""))) return null;
  // Strings as a whole, so that a bracket in one does not count.
  for (const [part] of plain.matchAll(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|[^"'()[\]{}]+|[^]/g)) {
    const end = { "(": ")", "[": "]", "{": "}" }[part];
    if (/^[)\]}]$/.test(part)) {
      if (closing.pop() !== part) return null;
      if (!closing.length) flat += inside.length - 1 + part;
      else inside[inside.length - 1] += part;
    } else if (closing.length) inside[inside.length - 1] += part;
    else {
      flat += /^["'].+/.test(part) ? '""' : part;
      if (end) inside.push("");
    }
    if (end) closing.push(end);
  }
  return closing.length ? null : { flat, inside };
}

const item = new RegExp(`^(?:type\\s+)?${word}(?:\\s+as\\s+${word})?$`, "u");
const declared = new RegExp(`^(?:(?:declare|abstract|async)\\s+)*(?:const\\s+enum|function\\s*\\*|const|let|var|function|class|enum|interface|namespace|type)\\s*(?<=[\\s*])(${word})(?=[\\s(<:=;!{]|$)`, "u");
/** `, b = 1` after `export const a = 1`, but not the types in `<A, B>`. */
const second = new RegExp(`^(?:declare\\s+)?(?:const|let|var)\\s[^]*,\\s*${word}(?:\\s*[=:;!]|\\s*$|[ \\t]*\\n\\s*(?![\\s>,|&.[]))`, "u");

/** JSX that ends here but began before, so the text above it was not code. */
function endsJsx(text: string) {
  let open = 0;
  for (const [tag] of text.matchAll(/<\/|\/>|<[\p{ID_Start}$_>]/gu)) if (tag === "</" || tag === "/>") { if (!open--) return true; } else open++;
  return false;
}

/**
 * Exported names, types included, or null when they cannot be known (`export *`). Also for a user's file.
 * It is no parser: it reads statements that begin a line, outside all brackets, and gives null for any other use of the word `export`,
 * for a pattern or a second name in one `const`, for a template string inside another, and when brackets or quotes do not match.
 * What remains: text in JSX with several single quotes, backticks or brackets that happen to match can still hide or show a line.
 */
export function exportsOf(text: string): string[] | null {
  const names = new Set<string>(), top = outline(text);
  if (!top) return null;
  const statements = [...top.flat.matchAll(/^export\b(?![\p{ID_Continue}$])\s*([^\n]*(?:\n(?!export\b)[^\n]*)*)/gmu)];
  if (statements.length !== [...top.flat.matchAll(/(?<![\p{ID_Continue}$])export(?![\p{ID_Continue}$])/gu)].length) return null;
  for (const [, rest] of statements) {
    if (endsJsx(rest) || second.test(rest.split(/\n(?=(?:const|let|var|function|async|class|type|interface|enum|import|declare|abstract)\b)/, 1)[0])) return null;
    const braces = /^(?:type\s*)?\{(\d+)\}/.exec(rest), items = braces && top.inside[+braces[1]].split(",").map((one) => one.trim()).filter(Boolean);
    if (items && !items.every((one) => item.test(one))) return null;
    const name = /^default\b/.test(rest) ? "default" : (new RegExp(`^\\*\\s*as\\s+(${word})`, "u").exec(rest) ?? declared.exec(rest))?.[1];
    if (!items && !name) return null;
    for (const one of items ? listed(items.join(), "here") : [name!]) names.add(one);
  }
  return [...names];
}
