#!/usr/bin/env node
// Makes apps as a person would, with the packed CLI, and uses them in Chromium, on macOS and Linux: pnpm build, then CHROME_PATH=… node scripts/consumers/run.mjs [vite] [vite-tailwind] [next] [next-tailwind] [vite-react-18]
//   --cli <file>   this package instead of one packed from this checkout     --studio <folder>   the built site, `out` without it
//   --dir <folder> make the apps here and keep them                          --reuse             take the apps that are there as they are, with the pages of the test anew
//   --look         only compare the look with the studio's                   --only <text>       only the families with this name; "select:keys" only these parts of it
import { execFile, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { availableParallelism, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { encode, list } from "../../app/token-studio/core.ts";
import { starters } from "../../app/token-studio/starters.ts";
import { withSourceBrowser } from "../source-browser-session.mjs";
import { compare, family, look, missing, serverPage, tools } from "./pages.mjs";

/** The tools are fetched for the run. Packages are those of this day, so a run says the same tomorrow; move it on by hand. */
const day = "2026-12-28", made = { vite: "create-vite@9.4.2", next: "create-next-app@16.5.3", tailwind: "4.3.5" };
const projects = {
  vite: { kind: "vite" }, "vite-tailwind": { kind: "vite", tailwind: true }, next: { kind: "next", dev: true }, "next-tailwind": { kind: "next", tailwind: true },
  // The oldest that the components support: React 18, and the Base UI of this repository rather than the newest.
  "vite-react-18": { kind: "vite", packages: ["react@18.3.1", "react-dom@18.3.1", "@types/react@18", "@types/react-dom@18", "@base-ui/react@1.8.0"] },
};
const { values: options, positionals } = parseArgs({ allowPositionals: true, options: { cli: { type: "string" }, studio: { type: "string" }, dir: { type: "string" }, only: { type: "string" }, reuse: { type: "boolean" }, look: { type: "boolean" } } });
const names = positionals.length ? positionals : Object.keys(projects), root = fileURLToPath(new URL("../../", import.meta.url)), app = join(root, "scripts/consumers/app"), ids = list.map(({ id }) => id);
for (const name of names) if (!projects[name]) throw new Error(`No project ${name}. There are ${Object.keys(projects).join(", ")}`);
if (options.reuse && !options.dir) throw new Error("--reuse needs --dir");
const studio = resolve(options.studio ?? join(root, "out")), moss = starters.find(({ name }) => name === "Moss").design();
if (!existsSync(join(studio, "studio.html"))) throw new Error(`No built site in ${studio}: run pnpm build`);
if (options.dir) mkdirSync(options.dir, { recursive: true });
const work = realpathSync(options.dir ?? mkdtempSync(join(tmpdir(), "bambiui-consumers-"))), children = new Set();
const cleanup = () => { for (const child of children) stop(child); if (!options.dir) rmSync(work, { recursive: true, force: true, maxRetries: 5 }); };
process.once("exit", cleanup);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, () => process.exit(1));

const env = { ...process.env, npm_config_before: day, npm_config_audit: "false", npm_config_fund: "false", npm_config_update_notifier: "false", NEXT_TELEMETRY_DISABLED: "1", CI: "1" };
/** Runs a command to its end and gives what it printed. */
const run = (cwd, command, ...args) => new Promise((done, fail) => execFile(command, args, { cwd, env, maxBuffer: 1 << 26 }, (error, out, err) => error ? fail(new Error(`${[command, ...args].join(" ").slice(0, 200)}\n${out}${err}`)) : done(out)));
const stop = child => { children.delete(child); try { process.kill(-child.pid, "SIGKILL"); } catch {} };
const freePort = () => new Promise(done => { const server = createServer().listen(0, "127.0.0.1", () => { const { port } = server.address(); server.close(() => done(port)); }); });
/** A server of the app, for as long as the task takes. */
async function serve(dir, args, task) {
  const port = await freePort(), origin = `http://127.0.0.1:${port}`, child = spawn(process.execPath, [join(dir, "node_modules/next/dist/bin/next"), ...args, "-p", String(port), "-H", "127.0.0.1"], { cwd: dir, env, detached: true });
  let said = "";
  children.add(child);
  for (const stream of [child.stdout, child.stderr]) stream.on("data", chunk => { said += chunk; });
  try {
    for (const until = Date.now() + 30_000; !await fetch(origin).then(({ ok }) => ok, () => false);) { if (child.exitCode !== null || Date.now() > until) throw new Error(`next ${args[0]} does not answer\n${said}`); await delay(100); }
    return await task(origin, () => said);
  } finally { stop(child); }
}

/** The package that a release would have, in a folder of its own, as `npx` puts it. */
async function installCli() {
  const dir = join(work, "cli"), bin = join(dir, "node_modules/bambiui/dist/bambiui.mjs");
  if (options.reuse && existsSync(bin)) return bin;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  let file = options.cli && resolve(options.cli);
  if (!file) {
    await run(root, process.execPath, join(root, "scripts/build-cli.mjs"));
    file = join(dir, (await run(join(root, "cli"), "npm", "pack", "--ignore-scripts", "--silent", "--pack-destination", dir)).trim());
  }
  writeFileSync(join(dir, "package.json"), `{ "private": true }\n`);
  await run(dir, "npm", "install", file);
  return bin;
}

/** Scaffolds, installs and follows what the CLI prints. */
async function make(name, dir, bin) {
  const { kind, tailwind, packages } = projects[name], file = path => join(dir, path), edit = (path, change) => { const before = readFileSync(file(path), "utf8"), after = change(before); if (after === before) throw new Error(`${name}: nothing to change in ${path}`); writeFileSync(file(path), after); };
  rmSync(dir, { recursive: true, force: true });
  if (kind === "vite") await run(work, "npx", "--yes", made.vite, name, "--template", "react-ts", "--no-interactive");
  else await run(work, "npx", "--yes", made.next, name, "--ts", "--app", "--no-src-dir", "--no-linter", "--no-react-compiler", tailwind ? "--tailwind" : "--no-tailwind", "--import-alias", "@/*", "--use-npm", "--skip-install", "--disable-git");
  await run(dir, "npm", "install", ...packages ?? [], ...kind === "vite" && tailwind ? [`tailwindcss@${made.tailwind}`, `@tailwindcss/vite@${made.tailwind}`] : []);

  const styles = kind === "vite" ? "src/index.css" : "app/globals.css", entry = kind === "vite" ? "src/main.tsx" : "app/layout.tsx";
  const cli = (...args) => run(dir, process.execPath, bin, ...args);
  const printed = [await cli("init", encode(moss)), await cli("add", ...ids, "--examples")];
  // Its own words: the command to install with, and the lines or the file to import.
  for (const text of printed) for (const [, command] of text.matchAll(/^ {2}(npm install .+)$/gm)) await run(dir, "sh", "-c", command);
  const lines = printed[0].match(/^ *@import .+$/gm) ?? [], css = printed[0].match(/^ {2}(\S*bambiui\.css)$/m)?.[1];
  if (tailwind ? lines.length !== 2 : lines.length || !css) throw new Error(`${name}: init does not say how to import the CSS\n${printed[0]}`);

  if (kind === "vite") {
    rmSync(file("src/App.tsx")); rmSync(file("src/App.css"));
    cpSync(join(app, "vite/main.tsx"), file(entry));
    // The template has these on for Node.js and leaves `strict` to the version of TypeScript.
    edit("tsconfig.app.json", text => text.replace(`"compilerOptions": {`, `"compilerOptions": {\n    "strict": true,`));
    if (tailwind) edit("vite.config.ts", text => text.replace("plugins: [", "plugins: [tailwindcss(), ").replace("import react", `import tailwindcss from "@tailwindcss/vite";\nimport react`));
  } else {
    if (!/"strict": true/.test(readFileSync(file("tsconfig.json"), "utf8"))) throw new Error(`${name}: the template is not strict`);
    for (const path of ["layout.tsx", "page.tsx"]) cpSync(join(app, "next", path), file(join("app", path)));
    rmSync(file("app/page.module.css"), { force: true });
    for (const page of [...ids.map(id => `families/${id}`), "look"]) { mkdirSync(file(`app/${page}`), { recursive: true }); writeFileSync(file(`app/${page}/page.tsx`), `export { default } from "@/${page}";\n`); }
  }
  // The class that each page gives to its root. In a Tailwind project it is a utility, which wins over the layer of the components.
  const own = tailwind ? "@utility own { scroll-margin-top: 7px; }\n" : ".own { scroll-margin-top: 7px; }\n";
  writeFileSync(file(styles), [...tailwind ? [`@import "tailwindcss";`, ...lines.map(line => line.trim())] : [], readFileSync(join(app, "own.css"), "utf8") + own].join("\n"));
  if (!tailwind) edit(entry, text => text.replace(/import "\.\/(index|globals)\.css";/, `import "${css.replace(/^(src|app)\//, "./")}";\n$&`));
}

/** The pages of the test, which an app that is used again gets anew. */
const pagesOf = (name, dir) => ["families", "kit.tsx", "look.tsx"].forEach(path => cpSync(join(app, path), join(dir, projects[name].kind === "vite" ? "src" : "", path), { recursive: true }));

/** Uses one app. Gives what went wrong. */
async function check(name, dir) {
  const { kind, tailwind, dev } = projects[name], wrong = [];
  await run(dir, "npm", "run", "build");
  /** A browser at the app. Vite's pages are one file, which its server gives for every page. */
  const browse = (origin, task) => withSourceBrowser({
    outDir: kind === "vite" ? join(dir, "dist") : dir, log: true,
    beforeRequest: (path, res) => { if (kind !== "vite" || /\.\w+$/.test(path)) return true; res.writeHead(200, { "Content-Type": "text/html" }).end(readFileSync(join(dir, "dist/index.html"))); return false; },
  }, session => task(origin ? { ...session, origin } : session)).catch(error => { wrong.push(error.stack); });
  const [wanted, only] = (options.only ?? "").split(":");
  /** Several browsers take the families in turn, each a few, since a session has a time limit. One that does not start is not tried again. */
  const each = async (origin, task) => {
    const left = options.look ? [] : ids.filter(id => !wanted || id === wanted);
    await Promise.all(Array.from({ length: Math.min(left.length, availableParallelism() > 4 ? 5 : 3) }, () => (async () => { for (let began = true; began && left.length;) { began = false; await browse(origin, async session => { began = true; for (let i = 0, id; i < 8 && (id = left.shift()); i++) wrong.push(...await task(session, id)); }); } })()));
  };
  const pages = async origin => {
    await each(origin, (session, id) => family(session, id, { only }));
    if (origin && !wanted && !options.look) await browse(origin, async session => { wrong.push(...await serverPage(session)); });
    if (!wanted) await browse(origin, async session => {
      const { evaluate, open, mode } = tools(session), { found, widths } = await theStudio;
      await open("/look");
      const box = id => `[data-family="${id}"]`;
      await evaluate(`document.head.append(Object.assign(document.createElement("style"), { textContent: ${JSON.stringify(Object.entries(widths).map(([key, width]) => { const [id, name] = key.split(" "); return `${box(id)} [data-variant-name="${name}"] > :last-child { width: ${width}px; }`; }).join("\n"))} })), 0`);
      const here = await look(session, async (id, name) => { await mode(name); return box(id); });
      wrong.push(...compare(found, here.found).map(text => `look: ${text}`));
      console.log(`${name}: ${Object.keys(here.found).length} elements compared with the studio`);
      if (tailwind) {
        const [padding, themed, primary] = await evaluate(`(() => { const at = document.querySelector("[data-variant-name=Utilities]"), p = at.querySelector("p"); p.insertAdjacentHTML("afterend", '<i style="background: var(--bui-color-primary)"></i>'); return [getComputedStyle(at.querySelector("button")).paddingLeft, getComputedStyle(p).backgroundColor, getComputedStyle(at.querySelector("i")).backgroundColor]; })()`);
        if (padding !== "40px") wrong.push(`utilities: px-10 on a Button gives ${padding}`);
        if (themed !== primary) wrong.push(`utilities: bg-primary gives ${themed}, and the design has ${primary}`);
      }
    });
  };
  if (kind === "vite") await pages();
  else await serve(dir, ["start"], async (origin, said) => { await pages(origin); if (/error/i.test(said())) wrong.push(`next start says ${said()}`); });
  // Only the development build of React says which attribute the server wrote differently, and it warns about props that no element has. So each page opens there too, and the popup of its first case.
  if (dev && !options.look && !only) await serve(dir, ["dev"], origin => each(origin, async (session, id) => (await family(session, id, { only: "root" })).map(text => `in development: ${text}`)));
  return wrong;
}

if (options.only && !ids.includes(options.only.split(":")[0])) throw new Error(`No family ${options.only.split(":")[0]}`);
const gaps = missing(ids);
if (gaps.length) throw new Error(`The checks leave something out:\n${gaps.join("\n")}`);
const theStudio = withStudio();
theStudio.catch(() => {}); // it fails where it is awaited
async function withStudio() {
  let seen;
  await withSourceBrowser({ outDir: studio }, async session => {
    const { evaluate, click, wait, send, origin } = session;
    await send("Page.navigate", { url: `${origin}/studio` });
    await wait(`document.readyState === "complete" && document.querySelector("nav button")`);
    await click("header button[aria-expanded]");
    await click(`header ul button[title="Moss"]`);
    await wait(`document.querySelector("header button[aria-expanded]").title === "Moss"`);
    await evaluate(`[...document.querySelectorAll("button")].find(e => e.textContent.trim() === "Both" || e.getAttribute("aria-label") === "Both").click()`);
    await wait(`document.querySelectorAll("main div[data-bui-mode]").length === 2`);
    seen = await look(session, async (id, mode) => {
      const label = list.find(component => component.id === id).name;
      await evaluate(`[...document.querySelectorAll("nav button")].find(e => e.textContent.trim() === ${JSON.stringify(label)}).click()`);
      await wait(`[...document.querySelectorAll("h2")].some(e => e.textContent === ${JSON.stringify(label)})`);
      return `main div[data-bui-mode="${mode}"]`;
    });
  });
  return seen;
}

const bin = await installCli();
console.log(`bambiui ${(await run(work, process.execPath, bin, "--version")).trim()} from ${options.cli ?? (options.reuse ? "the folder" : "this checkout")}, apps in ${work}, Node.js ${process.version}`);
const results = await Promise.all(names.map(async name => {
  const dir = join(work, name), start = Date.now();
  try {
    if (!options.reuse || !existsSync(dir)) await make(name, dir, bin);
    const has = name => { try { return `${name} ${JSON.parse(readFileSync(join(dir, "node_modules", name, "package.json"), "utf8")).version}`; } catch {} };
    pagesOf(name, dir);
    const wrong = await check(name, dir);
    console.log(`${wrong.length ? "FAIL" : "PASS"} ${name} (${["react", "@base-ui/react", "vite", "next", "tailwindcss", "typescript"].map(has).filter(Boolean).join(", ")}) in ${Math.round((Date.now() - start) / 1000)} s${wrong.map(text => `\n  ${text}`).join("")}`);
    return !wrong.length;
  } catch (error) { console.log(`FAIL ${name}\n  ${error.stack}`); return false; }
}));
process.exitCode = results.every(Boolean) ? 0 : 1;
