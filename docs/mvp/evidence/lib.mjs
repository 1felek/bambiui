// Shared by the scripts in this folder: the clone under test, throwaway projects, the CLI, an MCP session and Chrome.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

const given = process.argv[2] ?? process.env.BAMBIUI_ROOT;
if (!given || !existsSync(join(given, "app/token-studio/core.ts"))) {
  console.error("Usage: node <script>.mjs <path of a bambiui clone> [section]. The clone needs pnpm install, pnpm build and pnpm build:cli.");
  process.exit(2);
}
export const root = resolve(given);
export const bin = join(root, "cli/dist/bambiui.mjs");
export const load = path => import(pathToFileURL(join(root, path)).href);
export const sleep = ms => new Promise(done => setTimeout(done, ms));
export const oneLine = text => text.trim().replace(/\s*\n\s*/g, " | ");

const only = process.argv[3];
/** Runs one named part, or skips it when another one was asked for on the command line. */
export async function section(name, run) {
  if (only && !name.split(" ").includes(only)) return;
  console.log(`\n## ${name}`);
  await run();
}

const scratch = mkdtempSync(join(tmpdir(), "bambiui-evidence-"));
const running = new Set();
process.on("exit", () => {
  for (const child of running) child.kill("SIGKILL");
  rmSync(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});
export const folder = () => mkdtempSync(join(scratch, "x-"));
/** A copy of the clone's tracked files at a commit, in a temporary folder. */
export function checkout(commit) {
  const dir = folder();
  execFileSync("tar", ["-x", "-C", dir], { input: execFileSync("git", ["-C", root, "archive", commit], { maxBuffer: 1 << 28 }) });
  return dir;
}
function start(command, args, options) {
  const child = spawn(command, args, options);
  running.add(child);
  child.once("exit", () => running.delete(child));
  return child;
}

/* ---------- CLI ---------- */

/** A new project in `dir`, beside an `outside` folder that no run should touch. */
export function project(dependencies = {}) {
  const base = folder(), dir = join(base, "project"), outside = join(base, "outside");
  mkdirSync(join(dir, "src"), { recursive: true });
  mkdirSync(outside);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ dependencies }));
  return { dir, outside };
}
export function cli(dir, ...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [bin, ...args], { cwd: dir, encoding: "utf8" });
  return { exit: status, text: stdout + stderr };
}
export const readJson = path => JSON.parse(readFileSync(path, "utf8"));

/* ---------- MCP ---------- */

/** A hand-written client on the stdio of the built server. `call` gives { failed, text }. */
export function agent(studio, { dir = project().dir, program = bin } = {}) {
  const child = start(process.execPath, [program, "mcp", "--no-open", "--studio", studio], { cwd: dir, stdio: ["pipe", "pipe", "inherit"] });
  const waiting = new Map(), stray = [];
  let last = 0;
  createInterface({ input: child.stdout }).on("line", line => {
    const message = JSON.parse(line), done = waiting.get(message.id);
    if (done) done(message); else stray.push(message);
  });
  const send = message => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
  const request = (method, params) => {
    const id = ++last, answer = new Promise(done => waiting.set(id, done));
    send({ id, method, params });
    return { id, answer };
  };
  const begin = (name, args = {}) => {
    const { id, answer } = request("tools/call", { name, arguments: args });
    return { id, answer: answer.then(({ result, error }) => error ? { failed: true, text: JSON.stringify(error) } : { failed: Boolean(result.isError), text: result.content[0].text }) };
  };
  return {
    dir, stray, begin,
    ask: (method, params) => request(method, params).answer,
    raw: text => child.stdin.write(text + "\n"),
    call: (name, args) => begin(name, args).answer,
    cancel: requestId => send({ method: "notifications/cancelled", params: { requestId } }),
    link: async () => /(\S+#agent=(\d+)\.([\w-]+))/.exec((await begin("connect_studio").answer).text).slice(1),
    stop: () => child.kill(),
  };
}
export const setHeight = height => ({ target: "studio", changes: { components: { button: { height } } } });

/* ---------- Chrome ---------- */

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const keys = { Tab: 9, Enter: 13, Escape: 27, ArrowRight: 39, ArrowDown: 40 };

/**
 * Serves the built site and gives `task` a function that opens tabs in a headless Chrome with a new, temporary profile.
 * Tabs of one `store` share browser storage; every call of `store()` starts with an empty one.
 */
export async function browser(task) {
  const site = join(root, "out");
  const server = createServer((request, response) => {
    let path = resolve(site, `.${decodeURIComponent(new URL(request.url, "http://x").pathname)}`);
    if (path !== site && !path.startsWith(site + sep)) return response.writeHead(403).end();
    if (!extname(path)) path = existsSync(`${path}.html`) ? `${path}.html` : join(path, "index.html");
    if (!existsSync(path)) return response.writeHead(404).end();
    response.writeHead(200, { "Content-Type": types[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const chrome = start(process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
    "--headless=new", `--user-data-dir=${folder()}`, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check",
    "--disable-background-networking", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  const address = await new Promise((done, fail) => {
    let text = "";
    chrome.once("error", fail);
    chrome.once("exit", () => fail(new Error(`Chrome ended: ${text}`)));
    chrome.stderr.on("data", chunk => { const url = /ws:\/\/\S+/.exec(text += chunk); if (url) done(url[0]); });
  });
  const socket = new WebSocket(address), waiting = new Map(), listeners = [];
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let last = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data), pending = waiting.get(message.id);
    if (!pending) return listeners.forEach(listen => listen(message));
    waiting.delete(message.id);
    if (message.error) pending.fail(new Error(message.error.message)); else pending.done(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => {
    const id = ++last, timer = setTimeout(() => fail(new Error(`Chrome did not answer ${method}`)), 30_000);
    waiting.set(id, { done: result => { clearTimeout(timer); done(result); }, fail: error => { clearTimeout(timer); fail(error); } });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

  async function tab(browserContextId, path) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const cdp = (method, params) => send(method, params, sessionId), errors = [];
    listeners.push(({ sessionId: from, method, params }) => {
      if (from !== sessionId) return;
      if (method === "Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description?.split("\n")[0] ?? params.exceptionDetails.text);
      if (method === "Page.javascriptDialogOpening") cdp("Page.handleJavaScriptDialog", { accept: true });
    });
    await cdp("Runtime.enable");
    await cdp("Page.enable");
    await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
    /** Runs an expression in the page and gives its value. */
    const run = async expression => {
      const { result, exceptionDetails } = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const until = async (condition, ms = 10_000) => {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(40)) if (await run(`Boolean(${condition})`).catch(() => false)) return;
      throw new Error(`Never true: ${condition}`);
    };
    const size = (width, height) => cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    /** `go` loads a path of the site and waits until React has taken over. */
    const go = async to => {
      await cdp("Page.navigate", { url: to.startsWith("http") ? to : origin + to });
      await sleep(100);
      await until(`document.readyState === "complete" && [...document.querySelectorAll("button")].some(e => Object.keys(e).some(k => k.startsWith("__reactProps")))`);
      await sleep(150);
    };
    const mouse = (type, x, y, more) => cdp("Input.dispatchMouseEvent", { type, x, y, ...more });
    const press = async (key, modifiers = 0) => {
      const text = key === "Enter" ? "\r" : key.length === 1 && !modifiers ? key : undefined;
      const code = key.length > 1 ? key : /\d/.test(key) ? `Digit${key}` : `Key${key.toUpperCase()}`;
      const event = { key, code, windowsVirtualKeyCode: keys[key] ?? key.toUpperCase().charCodeAt(0), modifiers };
      await cdp("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", text, ...event });
      await cdp("Input.dispatchKeyEvent", { type: "keyUp", ...event });
      await sleep(50);
    };
    /** The visible button or link with this text or accessible label, as an expression. */
    const control = (name, scope = "body") => `[...document.querySelectorAll(${JSON.stringify(`${scope} button, ${scope} a`)})].find(e => (e.textContent.trim() === ${JSON.stringify(name)} || e.getAttribute("aria-label") === ${JSON.stringify(name)}) && e.checkVisibility())`;
    const at = element => run(`(() => { const e = ${element}; e.scrollIntoView({ block: "center", behavior: "instant" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    const click = async element => {
      const { x, y } = await at(element), button = { button: "left", clickCount: 1 };
      await mouse("mouseMoved", x, y);
      await mouse("mousePressed", x, y, { ...button, buttons: 1 });
      await mouse("mouseReleased", x, y, button);
      await sleep(200);
    };
    const menu = `document.querySelector("header button[aria-expanded]")`;
    await size(1440, 1000);
    await go(path);
    return {
      cdp, errors, run, until, size, go, mouse, press, control, click, menu,
      type: async text => { for (const letter of text) await press(letter); },
      pick: (name, scope) => click(control(name, scope)),
      focus: element => run(`(${element}).focus()`),
      focused: () => run(`(() => { const e = document.activeElement; return e === document.body ? "body" : (e.getAttribute("aria-label") || e.id || e.textContent.trim().slice(0, 40) || e.className); })()`),
      value: id => run(`document.getElementById(${JSON.stringify(id)}).value`),
      /** Shows one entry of the list on the left. */
      show: async name => { await run(`[...document.querySelectorAll("nav button")].find(e => e.textContent === ${JSON.stringify(name)}).click()`); await sleep(250); },
      /** Opens a design system by name, or uses "New" and "Duplicate", through the menu in the header. */
      system: async name => { await click(menu); await click(control(name, "header")); await press("Escape"); },
      open: () => run(`${menu}.textContent`),
      systems: () => run(`Object.entries({ ...localStorage }).filter(([k]) => k.startsWith("bambiui.token-studio.system.v1.")).map(([, v]) => JSON.parse(v)).map(s => ({ name: s.name, spacing: s.design.foundation.spacing, components: s.design.components }))`),
      notes: () => run(`[...document.querySelectorAll("[role=status], [role=alert]")].map(e => e.textContent).filter(t => t && t !== "Loading")`),
      connect: async url => { await run(`location.href = ${JSON.stringify(url)}`); await until(`document.querySelector('[aria-label="AI agent"]')`); await click(control("Connect", '[aria-label="AI agent"]')); await until(`document.querySelector('header [aria-label="Agent connected"]')`); },
      picture: async clip => (await cdp("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } })).data,
    };
  }
  try {
    await task({
      origin,
      store: async () => { const { browserContextId } = await send("Target.createBrowserContext"); return (path = "/studio") => tab(browserContextId, path); },
    });
  } finally {
    const gone = new Promise(done => chrome.once("exit", done));
    socket.close();
    chrome.kill("SIGKILL");
    await gone;
    server.closeAllConnections();
    server.close();
  }
}
