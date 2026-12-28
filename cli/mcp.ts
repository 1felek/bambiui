/**
 * `bambiui mcp`: lets the reader's own AI agent edit designs, over the Model Context Protocol on stdin and stdout.
 * A design is either the one open in the studio, through bridge.ts, or this project's bambiui.json. Each call names which,
 * so a closed tab is an error and never an edit of the other one.
 * Written against revision 2026-07-28, which has no handshake; clients of earlier revisions start with `initialize`.
 */
import { spawn } from "node:child_process";
import { resolve as resolvePath } from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { byId, contrastGoals, create, decode, derived, encode, groups, list, lowContrasts, patch, ratioText, refs, resolve, semantic, shadowLimits, stops, value, type Design, type Token, type TokenValue } from "../app/token-studio/core.ts";
import { baseFontSizeField, radiusField, spacingField, typographyNumericFields } from "../app/token-studio/foundation/units.ts";
import { closure, exportsOf, importsOf, packages, type Sources } from "../app/token-studio/sources.ts";
import { Bridge, type Command, type Reply } from "./bridge.ts";
import { CliError, hold, systemError, visible } from "./files.ts";
import { parseProblem, projectFolder, readConfig, run, type Context } from "./run.ts";

const modern = "2026-07-28", legacy = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const meta = "io.modelcontextprotocol/";
type Arguments = Record<string, unknown>;
type Target = "studio" | "project";
export type McpContext = Pick<Context, "cwd" | "version" | "sources" | "showcases" | "tested">;

const instructions = `bambiui makes design systems for Base UI React components: a foundation (brand color, spacing, corners, type) and tokens per component that point at it.
Every call names its target. "studio" is the design system open in the user's browser, where they see each change at once and can undo it, while a system you create there stays until they delete it; call connect_studio first. The user can open another system at any time, so read the studio's design before you change it or copy it to the project; both are refused when another system is open than the one you were last told about. "project" is bambiui.json in this project, and its generated CSS.
Prefer the studio when the user wants to look and adjust, and copy the result with create_design (target "project", from "studio") when they want it in their code.
Look tokens up with get_component before changing them. Prefer foundation changes for a change of the whole look, and references such as color.primary or shape.md over fixed values, so light mode, dark mode and later changes keep working. Read the contrast warnings a change returns.
In the user's code, import the components that add_components installs, such as <Button variant="soft">, and give them your own content. get_component has their exports, source and an example.`;

/* ---------- tool definitions ---------- */
const range = ({ min, max }: { min: number; max: number }, description?: string) => ({ type: ["number", "null"], minimum: min, maximum: max, ...(description && { description }) });
const sizes = (field: { min: number; max: number }, description: string) => ({ type: "object", description, properties: { sm: range(field), md: range(field), lg: range(field) }, additionalProperties: false });
const hex = { type: ["string", "null"], pattern: "^#[0-9a-fA-F]{6}$" };
const overrides = { type: ["object", "null"], properties: Object.fromEntries(semantic.map(ref => [ref.slice(6), hex])), additionalProperties: false };
const target = { type: "string", enum: ["studio", "project"], description: "studio: the system open in the connected studio tab. project: bambiui.json in the project folder." };
const ids = { type: "array", items: { type: "string", enum: list.map(({ id }) => id) }, minItems: 1 };
const object = (properties: object, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });

const tools = [
  {
    name: "connect_studio", title: "Connect the studio",
    description: "Opens the bambiui studio in the user's browser and waits up to 45 seconds for them to press Connect there. After that, target \"studio\" works on the system they have open. If it is not connected in time, give the user the link and call this again.",
    inputSchema: object({}), annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "list_components", title: "List components",
    description: "Every component id with its name, by group. Use the ids in the other tools.",
    inputSchema: object({}), annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_component", title: "Read a component",
    description: "The tokens of one or more components: current value, type, allowed range or references, and the resolved color in light and dark. In the studio it also names the open system. It also lists what the component's file exports. Call it before changing a component, since token names differ between components.",
    inputSchema: object({ target, ids, example: { type: "boolean", description: "Also return the React example, which shows every variant in use, and the names of the files and packages it imports, with those that the component itself does not need. The classes and data attributes are in the source." }, source: { type: "boolean", description: "Also return the source of the component as add_components installs it, and the names of the files and packages it imports." } }, ["target", "ids"]),
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_design", title: "Read the design",
    description: "The whole design: its foundation, the component tokens that differ from the defaults, the components left out, and text, graphics and icons that are hard to read.",
    inputSchema: object({ target }, ["target"]), annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "update_design", title: "Change the design",
    description: "Changes foundation values, component tokens or the included components. Read the studio's design first. Send only what changes; null goes back to the default. Either all changes apply or none, and errors say what is allowed. In the studio it is one undo step, and changing a starter (Fawn, Moss, Flint) makes a copy. In the project it writes bambiui.json and the CSS. Returns each value before and after.",
    inputSchema: object({ target, changes: object({
      foundation: object({
        color: object({
          source: { ...hex, description: "Brand color. All other colors are generated from it, for light and dark." },
          overrides: { type: ["object", "null"], description: "Fixed colors in place of generated ones, per mode. Null goes back to the generated color.", properties: { light: overrides, dark: overrides }, additionalProperties: false },
        }),
        spacing: sizes(spacingField, "px"), shape: sizes(radiusField, "Corner radius in px"),
        typography: object({
          fontFamily: { type: ["string", "null"], enum: ["system", "serif", "mono", null], description: "For a named font, set the fontFamily token of components." },
          fontSize: range(baseFontSizeField, "px. text.sm and text.lg follow it."),
          fontWeight: { ...range(typographyNumericFields.fontWeight), type: ["integer", "null"] }, lineHeight: range(typographyNumericFields.lineHeight), letterSpacing: range(typographyNumericFields.letterSpacing, "px"),
        }),
      }),
      components: { type: "object", description: "Component id to its changed tokens, such as {\"button\": {\"radius\": \"full\", \"height\": 44, \"bg\": null}}. Null for a component resets all of it. Token names and allowed values come from get_component.", additionalProperties: { type: ["object", "null"] } },
      include: { type: ["array", "null"], items: ids.items, description: "Replaces the list of components in the CSS. Null includes all." },
    }) }, ["target", "changes"]),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "create_design", title: "Create or copy a design",
    description: "Starts a design, and copies one between the studio and the project. In the studio it adds a new system and opens it; the others stay. In the project it REPLACES the design in bambiui.json and writes the CSS, or sets both up when there is none yet; to copy the studio there, read its design first.",
    inputSchema: object({ target, from: { type: "string", description: "\"defaults\", \"studio\" (the open system), \"project\", or a design code that starts with bui1_." }, name: { type: "string", maxLength: 60, description: "Name of the new system in the studio. A project's design has no name." } }, ["target", "from"]),
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
  },
  {
    name: "add_components", title: "Add components",
    description: "Copies React components into the project, with the files they import, for the user to own and edit, and adds them to the CSS. Needs a bambiui.json; create_design makes one. Never replaces a file that is different: the answer names it, and only the user can replace it, with the CLI.",
    inputSchema: object({ ids, examples: { type: "boolean", description: "Also copy an example of each component, into a folder \"examples\" beside them." } }, ["ids"]), annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

/* ---------- describing designs ---------- */
const show = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));
const tokenRange = ({ min = 0, max, unit = "px" }: Token) => `${min} to ${max}${unit}`;
const sizeRefs = (type: Exclude<Token["type"], "size">) => refs[type].join(", ");
const allowed: Record<Token["type"], string> = {
  color: `#rrggbb, transparent, ${[...semantic, ...derived].join(", ")}, or colorScale.<neutral|primary>.<${stops.join("|")}>`,
  radius: `${sizeRefs("radius")}, or a number`, space: `${sizeRefs("space")}, or a number`, fontSize: `${sizeRefs("fontSize")}, or a number`,
  weight: `${sizeRefs("weight")}, or a number`, leading: `${sizeRefs("leading")}, or a number`, tracking: `${sizeRefs("tracking")}, or a number`,
  font: `${sizeRefs("font")}, or font names such as "Inter, sans-serif" (loading the font is up to the project)`, line: sizeRefs("line"), size: "a number",
  shadow: `${sizeRefs("shadow")}, or {${Object.entries(shadowLimits).map(([key, [min, max]]) => `${key}: ${min} to ${max}`).join(", ")}, color: #rrggbb}`,
};
const paint = (colors: Record<string, string>, v: TokenValue) => (v === "transparent" ? null : colors[String(v)] ?? String(v));

/** The files that one imports, and after them those that only these need. */
function imported(sources: Sources, path: string) {
  const direct = importsOf(sources, path).map(one => one.path), further = closure(sources, [path]).filter(one => one !== path && !direct.includes(one));
  return `${direct.join(", ") || "none"}${further.length ? `, and through them ${further.join(", ")}` : ""}`;
}

/** The packages that a component's file imports, and after them those that only the files it needs import. */
function packagesOf(sources: Sources, path: string) {
  const direct = packages(sources, [path]), further = packages(sources, closure(sources, [path])).filter(name => !direct.includes(name));
  return `${direct.join(", ") || "none"}${further.length ? `, and through them ${further.join(", ")}` : ""}`;
}

/** What a component's file exports, and on request its text and its example, each with what it imports. The texts are those that `add` writes. */
function code(sources: Sources, id: string, { source, example }: Arguments) {
  const file = `${id}.tsx`, shown = `examples/${file}`, ready = Object.hasOwn(sources, file), own = ready ? closure(sources, [file]) : [];
  return `${ready ? `\nExports of ${file}: ${exportsOf(sources[file])?.join(", ") ?? "unknown"}` : "\nThis version of bambiui has no component to install for it yet."}${
    source === true && ready ? `\n\nSource, ${file}:\n${sources[file]}\nFiles it imports, which add_components installs too: ${imported(sources, file)}\nPackages it imports: ${packagesOf(sources, file)}` : ""}${
    example === true ? `\n\nExample, ${shown}:\n${sources[shown]}\nFiles the example imports${ready ? ", which add_components installs with examples: true" : ""}: ${imported(sources, shown)}${
      ready ? `\nOf these, the component itself does not need: ${closure(sources, [shown]).filter(one => one !== shown && !own.includes(one)).join(", ") || "none"}` : ""}\nPackages that the example and all files it needs import: ${packages(sources, closure(sources, [shown])).join(", ") || "none"}` : ""}`;
}

function describe(design: Design, wanted: string[], sources: Sources, args: Arguments) {
  const colors = resolve(design), types = new Set<Token["type"]>();
  const parts = wanted.map(id => {
    const { name, tokens, needs } = byId.get(id)!;
    const lines = tokens.map(token => {
      types.add(token.type);
      const v = value(design, id, token.key), numeric = token.max === undefined ? "" : `, ${tokenRange(token)}`;
      const seen = token.type === "color" && v !== "transparent" ? `, light ${paint(colors.light, v)}, dark ${paint(colors.dark, v)}` : "";
      return `  ${token.key}: ${show(v)} (${token.type}${numeric}${seen}${design.components[id]?.[token.key] === undefined ? "" : `, default ${show(token.def)}`})`;
    });
    return `${name} [${id}]${needs ? `, built on ${needs.join(", ")}` : ""}${design.include.includes(id) ? "" : ", left out of the CSS"}\n${lines.join("\n")}${code(sources, id, args)}`;
  });
  return `${parts.join("\n\n")}\n\nAllowed values by type\n${[...types].map(type => `  ${type}: ${allowed[type]}`).join("\n")}`;
}

export const lowContrast = (design: Design) => lowContrasts(design).map(({ text, fill, mode, colors, ratio }) => `${text} on ${fill} in ${mode} mode: ${colors.join(" on ")} is ${ratioText(ratio)}:1`);
function warnings(design: Design) {
  const found = lowContrast(design), rest = found.length - 12;
  return found.length ? `\n\nHard to read. ${contrastGoals}\n${found.slice(0, 12).map(line => `  ${line}`).join("\n")}${rest > 0 ? `\n  and ${rest} more` : ""}` : "";
}

/** For the answer after a change in the studio. */
const saving = ({ name, unsaved }: Reply) => unsaved ? `\n\nNot saved: the browser's storage is full or blocked, so “${name}” as it is now is lost when the studio's tab closes. Tell the user, and offer to copy it to the project.` : "";

/* ---------- tools ---------- */
function openInBrowser(url: string) {
  const [command, ...args] = process.platform === "darwin" ? ["open"] : process.platform === "win32" ? ["rundll32", "url.dll,FileProtocolHandler"] : ["xdg-open"];
  const child = spawn(command, [...args, url], { stdio: "ignore", detached: true });
  child.on("error", () => { /* the link is in the answer */ });
  child.unref();
}

function createTools({ version, sources, showcases, tested }: McpContext, root: string, bridge: Bridge, browser: boolean) {
  let last: Promise<unknown> = Promise.resolve();
  /** Calls that read or write the project run one after another, in the order they arrived. Call it before the first `await` of a tool. One that was cancelled before its turn does nothing. */
  const inTurn = <T>(signal: AbortSignal, work: () => T | Promise<T>): Promise<T> => {
    const mine = last.then(() => { signal.throwIfAborted(); return work(); });
    last = mine.catch(() => { /* the caller answers it */ });
    return mine;
  };
  /** Holds the project's lock, against other programs. Not for work that waits for the studio, or for anything else: once it has begun, a cancellation does not stop it. */
  const locked = <T>(signal: AbortSignal, work: () => T | Promise<T>) => hold(projectFolder(root), work, signal);
  /** Runs a command of the CLI. Needs the lock. */
  const lines = async (args: string[], design?: Design) => {
    const out: string[] = [];
    await run(args, { cwd: root, version, sources, showcases, tested, design, held: true, print: line => out.push(line) });
    return out.join("\n");
  };
  const project = () => readConfig(root, true).design;
  /** Writes the project's design, and sets the project up when it has none. Needs the lock. */
  const write = (design: Design) => {
    let exists = true;
    try { project(); } catch (error) { if (!(error instanceof CliError) || !error.message.startsWith("No bambiui.json")) throw error; exists = false; }
    return lines([exists ? "update" : "init"], design);
  };
  /** Nothing follows a cancelled call: every step after the studio's answer would be one nobody asked for. It does not wait for that answer either, so the calls behind it go on. */
  const ask = async (command: Command, signal: AbortSignal) => {
    const cancelled = new Promise<never>((_, fail) => signal.addEventListener("abort", () => fail(signal.reason), { once: true }));
    const reply = await Promise.race([bridge.send(command, signal), cancelled]);
    signal.throwIfAborted();
    return reply;
  };
  /** For an answer that shows a design. */
  const read = async (from: Target, signal: AbortSignal): Promise<{ design: Design; name: string }> => {
    if (from === "project") return inTurn(signal, () => ({ design: project(), name: "bambiui.json" }));
    const reply = await ask({ type: "read" }, signal), design = decode(reply.code);
    bridge.report(reply);
    return { design, name: `“${reply.name}” in the studio` };
  };
  const targetOf = (args: Arguments): Target => {
    if (args.target !== "studio" && args.target !== "project") throw new Error('target: expected "studio" or "project"');
    return args.target;
  };
  const idsOf = (args: Arguments) => {
    const wanted = Array.isArray(args.ids) ? [...new Set(args.ids.map(String))] : [], unknown = wanted.filter(id => !byId.has(id));
    if (!wanted.length) throw new Error("ids: expected a list of component ids. list_components has them.");
    if (unknown.length) throw new Error(`Unknown component: ${unknown.join(", ")}. list_components has the ids.`);
    return wanted;
  };
  let opened = false;

  const handlers: Record<string, (args: Arguments, signal: AbortSignal) => Promise<string> | string> = {
    async connect_studio(_, signal) {
      const url = await bridge.link();
      signal.throwIfAborted();
      if (!bridge.connected) {
        const first = !opened;
        opened = true;
        if (first && browser) openInBrowser(url);
        // Without a browser to open, waiting would only keep the link from the user.
        if (first && !browser || !await bridge.arrival(45_000)) return `Not connected yet. Ask the user to open this link on this computer and press Connect, then call connect_studio again:\n${url}\nIf their browser blocks it, as Safari can, Chrome, Edge or Firefox should work.`;
        signal.throwIfAborted();
      }
      opened = false; // a tab that closes later is opened again
      const { name, design } = await read("studio", signal);
      return `Connected. ${name} is open, with ${Object.keys(design.components).length} components changed from the defaults.`;
    },
    list_components: () => groups.map(([group, members]) => `${group}\n${members.map(id => `  ${id}: ${byId.get(id)!.name}`).join("\n")}`).join("\n"),
    async get_component(args, signal) {
      const wanted = idsOf(args), { name, design } = await read(targetOf(args), signal);
      return `${name}\n\n${describe(design, wanted, sources, args)}`;
    },
    async get_design(args, signal) {
      const { name, design } = await read(targetOf(args), signal), { color, spacing, shape, typography } = design.foundation;
      const left = list.filter(({ id }) => !design.include.includes(id)).map(({ id }) => id), changed = Object.entries(design.components);
      return `${name}\n\nFoundation\n${Object.entries({ color, spacing, shape, typography }).map(([key, v]) => `  ${key}: ${JSON.stringify(v)}`).join("\n")}\n\nComponent tokens that differ from the defaults${changed.length ? "" : ": none"}\n${changed.map(([id, v]) => `  ${id}: ${JSON.stringify(v)}`).join("\n")}\n\nLeft out of the CSS: ${left.join(", ") || "none"}${warnings(design)}`;
    },
    async update_design(args, signal) {
      if (targetOf(args) === "project") {
        return inTurn(signal, () => locked(signal, async () => {
          const { design, changed } = patch(project(), args.changes);
          return changed.length ? `Changed\n${changed.map(line => `  ${line}`).join("\n")}\n\n${await write(design)}${warnings(design)}` : "Nothing changed: the design already had these values.";
        }));
      }
      const reply = await ask({ type: "patch", changes: args.changes, system: bridge.meant() }, signal), { name, changed = [] } = reply, hard = warnings(decode(reply.code));
      bridge.report(reply);
      return changed.length ? `Changed in “${name}”\n${changed.map(line => `  ${line}`).join("\n")}${saving(reply)}${hard}` : `Nothing changed: “${name}” already had these values.${saving(reply)}`;
    },
    async create_design(args, signal) {
      const to = targetOf(args), { from } = args;
      if (typeof from !== "string") throw new Error('from: expected "defaults", "studio", "project" or a design code');
      if (args.name !== undefined && (typeof args.name !== "string" || !args.name.trim() || args.name.length > 60)) throw new Error("name: expected 1 to 60 characters");
      /** The open system. A copy to the project replaces its design, so it has to be of the system the agent read. A new system in the studio only adds. */
      const load = async () => {
        const reply = await ask({ type: "read", ...(to === "project" && { system: bridge.meant() }) }, signal), design = decode(reply.code);
        // At once, not after the write: that can wait, and another tab may have taken over by its end.
        if (to === "project") bridge.report(reply);
        return { design, name: reply.name };
      };
      if (to === "project") {
        // The studio is asked at once and without the lock, and calls that came later wait for this one to be written.
        const asked = from === "studio" ? load() : null, given = from === "defaults" ? create() : from === "studio" || from === "project" ? null : decode(from);
        asked?.catch(() => { /* reported in its turn */ });
        return inTurn(signal, async () => {
          const open = await asked;
          return locked(signal, async () => {
            const design = open?.design ?? given ?? project();
            return `${open ? `Copied “${open.name}” from the studio.\n` : ""}${await write(design)}${warnings(design)}`;
          });
        });
      }
      const open = from === "studio" ? await load() : null;
      const source = open?.design ?? (from === "defaults" ? create() : from === "project" ? (await read("project", signal)).design : decode(from));
      const made = await ask({ type: "create", name: args.name as string | undefined, code: encode(source) }, signal);
      bridge.report(made);
      return `Created “${made.name}” in the studio${open ? `, a copy of “${open.name}”,` : ""} and opened it. Undo does not remove it, but the user can delete it there.${saving(made)}${warnings(source)}`;
    },
    add_components(args, signal) {
      const ids = idsOf(args);
      return inTurn(signal, () => locked(signal, () => lines(["add", ...ids, ...(args.examples === true ? ["--examples"] : [])])));
    },
  };
  return handlers;
}

/* ---------- protocol ---------- */
type Request = { id?: string | number | null; method?: unknown; params?: Arguments & { _meta?: Arguments } };
class ProtocolError extends Error { code: number; data?: unknown; constructor(code: number, message: string, data?: unknown) { super(message); this.code = code; this.data = data; } }

export async function mcp(args: string[], context: McpContext) {
  let options;
  try {
    options = parseArgs({ args, options: { cwd: { type: "string", default: "." }, studio: { type: "string", default: "https://bambiui.com" }, "no-open": { type: "boolean", default: false } } }).values;
    new URL(options.studio);
  } catch (error) { throw parseProblem(error, args); }
  const bridge = new Bridge(options.studio), handlers = createTools(context, resolvePath(context.cwd, options.cwd), bridge, !options["no-open"]);
  const serverInfo = { name: "bambiui", title: "bambiui", version: context.version }, capabilities = { tools: {} };
  const running = new Map<string | number, AbortController>(), work = new Set<Promise<void>>();
  // JSON leaves some control characters and direction marks as they are. Escaped, they are the same text to the reader of the JSON.
  const write = (message: object) => { process.stdout.write(visible(JSON.stringify({ jsonrpc: "2.0", ...message })) + "\n"); };

  async function result(method: unknown, params: NonNullable<Request["params"]>, signal: AbortSignal): Promise<object> {
    if (method === "initialize") return { protocolVersion: legacy.find(version => version === params.protocolVersion) ?? legacy[0], capabilities, serverInfo, instructions };
    if (method === "server/discover") return { supportedVersions: [modern], capabilities, instructions };
    if (method === "ping") return {};
    if (method === "tools/list") return { tools };
    if (method !== "tools/call") throw new ProtocolError(-32601, `Unknown method: ${method}`);
    const { name, arguments: input = {} } = params;
    if (typeof name !== "string" || !Object.hasOwn(handlers, name)) throw new ProtocolError(-32602, `Unknown tool: ${name}`);
    if (input === null || typeof input !== "object" || Array.isArray(input)) throw new ProtocolError(-32602, "arguments: expected an object");
    try { return { content: [{ type: "text", text: await handlers[name](input as Arguments, signal) }], isError: false }; }
    catch (error) { return { content: [{ type: "text", text: systemError(error) ?? (error as Error).message }], isError: true }; }
  }

  async function handle(line: string) {
    let message: Request;
    try { message = JSON.parse(line); } catch { return write({ id: null, error: { code: -32700, message: "Not valid JSON" } }); }
    if (message === null || typeof message !== "object" || Array.isArray(message) || typeof message.method !== "string") return write({ id: null, error: { code: -32600, message: "Expected one JSON-RPC request" } });
    const { id, method } = message, params = message.params ?? {};
    if (id === undefined || id === null) {
      if (method === "notifications/cancelled") running.get(params.requestId as string | number)?.abort();
      return;
    }
    const job = new AbortController(), { signal } = job, asked = params._meta?.[meta + "protocolVersion"];
    running.set(id, job);
    try {
      if (asked !== undefined && asked !== modern) throw new ProtocolError(-32022, "Unsupported protocol version", { supported: [modern], requested: asked });
      const value = await result(method, params, signal);
      // Earlier revisions do not know these fields.
      if (!signal.aborted) write({ id, result: asked === undefined ? value : { resultType: "complete", ...value, ...((method === "server/discover" || method === "tools/list") && { ttlMs: 3_600_000, cacheScope: "public" }), _meta: { [meta + "serverInfo"]: serverInfo } } });
    } catch (error) {
      const { code = -32603, message, data } = error as Partial<ProtocolError> & Error;
      if (!signal.aborted) write({ id, error: { code, message, ...(data !== undefined && { data }) } });
    } finally { running.delete(id); }
  }

  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    if (!line.trim()) continue;
    const task: Promise<void> = handle(line).finally(() => work.delete(task));
    work.add(task);
  }
  // The client closed the input: stop waiting for the studio, answer what is left, and exit.
  bridge.close();
  await Promise.all(work);
}
