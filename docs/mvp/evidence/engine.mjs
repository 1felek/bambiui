// The design format and the output, without a browser: old designs, tests that miss a change, contrast, exports.
import { spawnSync } from "node:child_process";
import { readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { agent, checkout, cli, load, project, readJson, root, section } from "./lib.mjs";

const core = await load("app/token-studio/core.ts");
const { starters } = await load("app/token-studio/starters.ts");
const { contrastRatio, create, decode, encode, files, list, modes, normalize, refs, resolve, shadowLimits, value } = core;
const attempt = read => { try { return read(); } catch (error) { return `refused: ${error.message}`; } };
const code = content => `bui1_${Buffer.from(JSON.stringify(content)).toString("base64url")}`;

/* The commits each published CLI was built from; releases.mjs proves the match. */
const releases = { "0.3.0": "aafa9d41", "0.4.0": "998922a9", "0.5.0": "c9c62a5d" };
const literal = { color: () => "#123456", font: () => "Inter, sans-serif", line: () => "dashed", shadow: () => ({ x: 1, y: 2, blur: 3, spread: 0, color: "#112233", opacity: 20 }) };

await section("BF-14 designs of published releases", async () => {
  for (const [release, commit] of Object.entries(releases)) {
    const old = await import(pathToFileURL(join(checkout(commit), "app/token-studio/core.ts")).href), result = [];
    const every = choose => ({ ...old.create(), components: Object.fromEntries(old.list.map(({ id, tokens }) => [id, Object.fromEntries(tokens.map(token => [token.key, choose(token)]))])) });
    const designs = {
      defaults: old.create(),
      references: every(token => old.refs[token.type]?.find(ref => ref !== token.def) ?? token.max),
      literals: every(token => literal[token.type]?.() ?? token.max),
    };
    let equal = 0, compared = 0;
    for (const design of Object.values(designs)) for (const text of [old.encode(design), old.files(design).json]) {
      const read = decode(text);
      for (const { id, tokens } of old.list) for (const { key } of tokens) {
        compared++;
        if (JSON.stringify(value(read, id, key)) === JSON.stringify(old.value(design, id, key))) equal++;
      }
      result.push(JSON.stringify(read.foundation) === JSON.stringify(design.foundation));
    }
    console.log(`${release}: ${old.list.length} components, ${equal} of ${compared} token values equal, foundation equal in ${result.filter(Boolean).length} of ${result.length}`);
  }
});

await section("BF-14 BF-15 changes that no test notices", async () => {
  const catalog = "app/token-studio/catalog.ts";
  const saved = code({ f: {}, c: { button: { softBg: "#112233" } } });
  for (const [name, change] of [
    ["button.softBg renamed to tintBg", text => text.replace('color("softBg"', 'color("tintBg"').replaceAll("--bui-button-soft-bg", "--bui-button-tint-bg")],
    ["dialog.padding default 24 to 32", text => text.replace(/const modalTokens = .*/, line => line.replace('size("padding", 24', 'size("padding", 32'))],
  ]) {
    const dir = checkout("HEAD"), before = readFileSync(join(dir, catalog), "utf8"), after = change(before);
    if (after === before) throw new Error(`${name}: the source has changed, update this script`);
    writeFileSync(join(dir, catalog), after);
    symlinkSync(join(root, "node_modules"), join(dir, "node_modules"));
    const { stdout } = spawnSync(process.execPath, ["--test"], { cwd: dir, encoding: "utf8", env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
    const next = await import(pathToFileURL(join(dir, "app/token-studio/core.ts")).href);
    console.log(`${name}: tests ${/pass \d+/.exec(stdout)?.[0]}, ${/fail \d+/.exec(stdout)?.[0]}`);
    console.log(`  a saved design with softBg: ${attempt(() => next.decode(saved) && "loads")} | dialog.padding of a saved design: ${value(create(), "dialog", "padding")} -> ${next.value(next.decode(code({ f: {} })), "dialog", "padding")}`);
  }
});

await section("BF-08 unknown parts of a design", () => {
  const unknown = JSON.parse(files(create()).json);
  unknown.foundation.motion = { fast: 100 };
  console.log(`unknown foundation domain in a code: ${attempt(() => decode(code({ f: { motion: { fast: 100 } } })) && "accepted, dropped")}`);
  console.log(`the same in JSON: ${attempt(() => decode(JSON.stringify(unknown)) && "accepted")}`);
});

await section("BF-16 contrast warnings", async () => {
  const { lowContrast } = await load("cli/mcp.ts");
  for (const [name, components] of Object.entries({
    "near-black table.selectedBg under default text": { table: { selectedBg: "#111111" } },
    "pale toast.error": { toast: { error: "#ffe0e0" } },
    "white text on a black tabs.tabBg (readable)": { tabs: { tabBg: "#000000", text: "#ffffff" } },
    "white text on a white button (control)": { button: { bg: "#ffffff", text: "#ffffff" } },
  })) console.log(`${name}: ${lowContrast({ ...create(), components }).join(" ; ") || "no warning"}`);
});

await section("BF-21 contrast of state indicators", () => {
  const columns = starters.flatMap(({ name }) => modes.map(mode => `${name} ${mode}`));
  console.log(columns.join(" | "));
  for (const [name, id, front, back] of [
    ["list highlight on popup", "select", "itemHighlight", "popupBg"],
    ["active Tabs tab on page", "tabs", "tabActiveBg"],
    ["underline of the active Tabs tab on page", "tabs", "indicator"],
    ["current Navigation menu link on page", "navigation-menu", "activeBg"],
    ["menu highlight on popup", "menu", "itemHighlight", "popupBg"],
    ["pressed Toolbar button on bar", "toolbar", "pressedBg", "bg"],
    ["pressed Toggle group item on group", "toggle-group", "pressedBg", "bg"],
    ["progress bar on track", "progress", "indicator", "track"],
  ]) {
    const ratios = starters.flatMap(starter => {
      const design = starter.design(), colors = resolve(design);
      return modes.map(mode => {
        const hex = key => { const chosen = key ? value(design, id, key) : "color.background"; return colors[mode][chosen === "transparent" ? "color.background" : chosen] ?? chosen; };
        return contrastRatio(hex(front), hex(back)).toFixed(2);
      });
    });
    console.log(`${name}: ${ratios.join(" | ")}`);
  }
});

await section("BF-23 durations in tokens.json", () => {
  const tokens = JSON.parse(files(create()).dtcg);
  for (const mode of modes) for (const id of ["skeleton", "spinner"]) console.log(`${mode} ${id}.duration: ${JSON.stringify(tokens[mode].component[id].duration)}`);
});

await section("BF-37 a font named like an object method", () => {
  const design = { ...create(), components: { button: { fontFamily: "constructor" } } };
  console.log(`CSS: ${attempt(() => /--bui-button-font-family:[^;]*/.exec(files(design).css)[0])}`);
});

await section("BF-69 largest design", () => {
  const design = create(), longest = { font: `Aa ${"bcdefghij ".repeat(11)}xyz`, color: "colorScale.primary.500", line: refs.line.at(-1), shadow: { ...Object.fromEntries(Object.entries(shadowLimits).map(([key, [low, high]]) => [key, key === "blur" ? high : key === "opacity" ? 99 : low])), color: "#aabbcc" } };
  design.include = design.include.slice(1);
  for (const { id, tokens } of list) design.components[id] = Object.fromEntries(tokens.map(token => [token.key, longest[token.type] ?? (token.type === "size" ? token.max : [...refs[token.type]].sort((a, b) => b.length - a.length)[0])]));
  for (const mode of modes) for (const key of core.semantic) design.foundation.color.overrides[mode][key.slice(6)] = "#aabbcc";
  const { json } = files(design);
  console.log(`code ${encode(design).length} characters, bambiui.json ${json.length} | both load: ${attempt(() => Boolean(decode(encode(design)) && decode(json)))}`);
});

/* ---------- for the claims in baseline.md ---------- */

let seed = 7;
const random = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const any = array => array[Math.floor(random() * array.length)];
const hex = () => `#${Math.floor(random() * 0xffffff).toString(16).padStart(6, "0")}`;
function randomToken(token) {
  if (token.type === "color") return random() < 0.5 ? hex() : any(refs.color);
  if (token.type !== "size" && random() < 0.5) return any(refs[token.type]);
  return literal[token.type]?.() ?? Math.round((token.min ?? 0) + random() * (token.max - (token.min ?? 0)));
}
function randomDesign() {
  const design = create();
  design.foundation.color.source = hex();
  for (const { id, tokens } of list) for (const token of tokens) if (random() < 0.15) (design.components[id] ??= {})[token.key] = randomToken(token);
  if (random() < 0.5) design.include = design.include.filter(() => random() < 0.6);
  return normalize(design);
}

await section("parity of engine, CLI and MCP output", async () => {
  const designs = [create(), ...starters.map(starter => starter.design()), ...Array.from({ length: 6 }, randomDesign)];
  let equal = 0, compared = 0;
  for (const design of designs) {
    const expected = files(design), dirs = [project().dir, project().dir, project().dir];
    cli(dirs[0], "init", encode(design), "--tailwind", "src/theme.css");
    writeFileSync(join(dirs[1], "design.json"), expected.json);
    cli(dirs[1], "init", "design.json", "--tailwind", "src/theme.css");
    cli(dirs[2], "init", "--tailwind", "src/theme.css");
    const server = agent("http://localhost:39117", { dir: dirs[2] });
    await server.call("create_design", { target: "project", from: encode(design) });
    server.stop();
    for (const dir of dirs) {
      const text = name => readFileSync(join(dir, "src", name), "utf8").replace(/^.*\n/, "");
      const { output, ...json } = readJson(join(dir, "bambiui.json"));
      for (const same of [text("bambiui.css") === expected.css, text("theme.css") === expected.tailwind, Boolean(output) && JSON.stringify(json) === JSON.stringify(JSON.parse(expected.json))]) { compared++; if (same) equal++; }
    }
  }
  console.log(`${designs.length} designs, 3 ways in, 3 files each: ${equal} of ${compared} equal to the engine`);
});

await section("random input", () => {
  const odd = [null, true, 0, -1, 1e308, "", "red", "#fff", "#12345g", "#123456;}", "red;}body{display:none}", "</style><script>", "Inter;}", "In\u2028ter", "A".repeat(121), "color.__proto__", "constructor", "color.primary", "shape.md", "full", "__proto__", "\u0000", [], {}, ["#123456"], { toString: 1 }];
  const structure = css => css.replace(/:[^;{}]*;/g, ":;").length;
  let accepted = 0, faults = 0, explained = 0;
  const total = 20_000;
  for (let i = 0; i < total; i++) {
    const document = JSON.parse(files(create()).json);
    for (let n = 0; n < 3; n++) { const { id, tokens } = any(list), token = any(tokens); (document.components[id] ??= {})[token.key] = random() < 0.6 ? randomToken(token) : any(odd); }
    if (random() < 0.1) any([document, document.foundation, document.components])[any(["__proto__", "version", "css;}", "color"])] = any(odd);
    let design;
    try { design = decode(JSON.stringify(document)); } catch { continue; }
    accepted++;
    const { css } = files(design), again = decode(encode(design));
    if (/[<>]\/|<script|display:none\}|undefined|NaN|native code/.test(css) || structure(css) !== structure(files({ ...create(), include: design.include }).css) || JSON.stringify(again.components) !== JSON.stringify(design.components)) {
      faults++;
      if (JSON.stringify(design.components).includes('"constructor"')) explained++;
    }
  }
  console.log(`${total} inputs, ${accepted} accepted, ${faults} with broken CSS or a changed round trip, ${explained} of them with a font named "constructor" (BF-37)`);
});
