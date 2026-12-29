import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { createServer } from "node:http";
import { mkdtemp, readFile, realpath, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, resolve, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

export async function waitForPageTarget({ profile, signal, timeout = 12_000 }) {
  const deadline = new AbortController();
  const startup = AbortSignal.any([signal, deadline.signal]);
  let waitingFor = "DevToolsActivePort";
  const timer = setTimeout(() => deadline.abort(new Error(`Chromium startup timed out after ${timeout}ms waiting for ${waitingFor}`)), timeout);
  try {
    let port;
    while (!port) {
      startup.throwIfAborted();
      try {
        const value = Number((await readFile(resolve(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]);
        if (Number.isInteger(value) && value > 0 && value <= 65535) port = value;
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      if (!port) await delay(100, undefined, { signal: startup });
    }

    const endpoint = `http://127.0.0.1:${port}/json/list`;
    waitingFor = `a page target with a debugger WebSocket URL at ${endpoint}`;
    for (;;) {
      startup.throwIfAborted();
      const response = await fetch(endpoint, {
        signal: AbortSignal.any([startup, AbortSignal.timeout(5000)]),
        redirect: "error",
      });
      if (!response.ok) throw new Error(`Chromium ${endpoint} returned HTTP ${response.status}`);
      const targets = await response.json();
      if (!Array.isArray(targets)) throw new Error(`Chromium ${endpoint} did not return a target list`);
      startup.throwIfAborted();
      for (const target of targets) {
        if (target?.type !== "page" || typeof target.webSocketDebuggerUrl !== "string") continue;
        const url = URL.parse(target.webSocketDebuggerUrl);
        if (url?.origin === `ws://127.0.0.1:${port}` && !url.username && !url.password && /^\/devtools\/page\/[^/]+$/.test(url.pathname)) return url.href;
      }
      await delay(100, undefined, { signal: startup });
    }
  } catch (error) {
    startup.throwIfAborted();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** What Chromium answers when the page went away with the question: no answer yet, since the next page can be asked again. */
const replaced = /^(Inspected target navigated or closed|Execution context was destroyed)/;
/** Asks until the condition holds. Any other error, and a page that does not come back in time, fails. */
export async function waitUntil(evaluate, expression, { until, errors = [] }) {
  let gone;
  do {
    assert.deepEqual(errors, [], "Browser runtime errors");
    try { gone = undefined; if (await evaluate(`Boolean(${expression})`)) return; }
    catch (error) { if (!replaced.test(error.message)) throw error; gone = error; }
    await delay(50);
  } while (Date.now() < until);
  throw new Error(`Wait timed out: ${expression}${gone ? ` (${gone.message})` : ""}`, { cause: gone });
}

/** Disposable static-host/browser session for Studio and landing smoke checks. With `log`, what the browser itself writes to the console as an error, such as a file that is not there, is an error too. */
export async function withSourceBrowser({ outDir, downloads, beforeRequest, log }, task) {
  let server, chrome, socket, profile, sequence = 0, stopped = false;
  const pending = new Map(), errors = [], abort = new AbortController(), ended = new AbortController();
  const browser = AbortSignal.any([abort.signal, ended.signal]);
  const downloadNames = new Map(), completedDownloads = [];
  const deadline = Date.now() + 115_000;
  function fail(error) { for (const item of pending.values()) { clearTimeout(item.timer); item.reject(error); } pending.clear(); }
  // A process that is stopped, or that ends while this still runs, takes its browser along. The finally below does not run then.
  const abandon = () => { chrome?.kill("SIGKILL"); if (profile) try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {} };
  process.once("exit", abandon);
  const watchdog = setTimeout(() => { abort.abort(); fail(new Error("Source browser session timed out")); chrome?.kill("SIGKILL"); }, 115_000);
  function send(method, params = {}) {
    if (browser.aborted) return Promise.reject(browser.reason);
    if (socket?.readyState !== WebSocket.OPEN) return Promise.reject(new Error("Source browser unavailable"));
    return new Promise((resolve, reject) => {
      const id = ++sequence, timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 7000);
      pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  }
  const wait = expression => waitUntil(evaluate, expression, { until: Math.min(deadline, Date.now() + 10_000), errors });
  async function waitForDownload() {
    const until = Math.min(deadline, Date.now() + 10_000);
    do {
      if (abort.signal.aborted) throw new Error("Browser download wait aborted");
      const result = completedDownloads.shift();
      if (result) {
        if (result.state !== "completed") throw new Error("Browser canceled the download");
        return result;
      }
      await delay(50);
    } while (Date.now() < until);
    throw new Error("Browser did not confirm download completion");
  }
  async function click(selector) {
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',behavior:'instant'})`);
    const point = await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(!r.width||!r.height||!e.contains(document.elementFromPoint(x,y)))throw Error('Occluded control');return {x,y}})()`);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", buttons: 1, clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", buttons: 0, clickCount: 1 });
  }
  try {
    const root = await realpath(resolve(outDir));
    // Without the type of the .txt files, which hold the pages for links, Next.js loads the page anew instead of going there.
    const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain" };
    server = createServer(async (req, res) => {
      try {
        if (!["GET", "HEAD"].includes(req.method)) { res.writeHead(405).end(); return; }
        const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
        if (beforeRequest && await beforeRequest(pathname, res) === false) return;
        let path = resolve(root, `.${pathname}`);
        const inside = (candidate) => candidate === root || candidate.startsWith(root + sep);
        if (!inside(path)) { res.writeHead(403).end(); return; }
        if (!extname(path)) { try { await stat(`${path}.html`); path += ".html"; } catch { path = resolve(path, "index.html"); } }
        path = await realpath(path);
        if (!inside(path)) { res.writeHead(403).end(); return; }
        const bytes = await readFile(path);
        res.writeHead(200, { "Content-Type": mime[extname(path)] || "application/octet-stream", "Cache-Control": "no-store" }); res.end(req.method === "HEAD" ? undefined : bytes);
      } catch { res.writeHead(404).end("Not found"); }
    });
    await new Promise((done, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", done); });
    const origin = `http://127.0.0.1:${server.address().port}`;
    profile = await mkdtemp(resolve(tmpdir(), "bambiui-test-browser-"));
    chrome = spawn(process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1", "--no-first-run", "--no-default-browser-check", "--disable-background-networking", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    const browserFailure = (message, cause) => new Error(stderr.trim() ? `${message}\nChromium stderr:\n${stderr.trim()}` : message, { cause });
    function browserEnded(error) {
      if (stopped) return;
      ended.abort(error);
      fail(error);
    }
    chrome.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-4000); });
    chrome.once("error", error => browserEnded(browserFailure(`Could not launch Chromium: ${error.message}`, error)));
    chrome.once("exit", (code, signal) => browserEnded(browserFailure(`Chromium exited (${signal ?? `code ${code}`})`)));

    try {
      socket = new WebSocket(await waitForPageTarget({ profile, signal: browser }));
      const connection = AbortSignal.any([browser, AbortSignal.timeout(5000)]);
      let onAbort;
      try {
        await new Promise((done, reject) => {
          onAbort = () => reject(browser.aborted ? browser.reason : new Error("CDP connect timeout"));
          if (connection.aborted) { onAbort(); return; }
          connection.addEventListener("abort", onAbort, { once: true });
          socket.addEventListener("open", done, { once: true });
          socket.addEventListener("error", () => reject(new Error("CDP connect failure")), { once: true });
        });
      } finally { connection.removeEventListener("abort", onAbort); }
    } catch (error) {
      browser.throwIfAborted();
      throw browserFailure(`Chromium debugger startup failed: ${error.message}`, error);
    }
    socket.addEventListener("message", ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) { const item = pending.get(message.id); if (item) { clearTimeout(item.timer); pending.delete(message.id); if (message.error) item.reject(new Error(message.error.message)); else item.resolve(message.result); } }
      else if (message.method === "Browser.downloadWillBegin") downloadNames.set(message.params.guid, message.params.suggestedFilename);
      else if (message.method === "Browser.downloadProgress" && message.params.state !== "inProgress") completedDownloads.push({ ...message.params, suggestedFilename: downloadNames.get(message.params.guid) });
      else if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
      else if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") errors.push(message.params.args.map((arg) => arg.value || arg.description).join(" "));
      else if (message.method === "Log.entryAdded" && message.params.entry.level === "error") errors.push(`${message.params.entry.text} ${message.params.entry.url ?? ""}`.trim());
    });
    socket.addEventListener("close", () => { if (!stopped) fail(new Error("CDP disconnected")); });
    await send("Runtime.enable"); await send("Page.enable"); if (log) await send("Log.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    if (downloads) await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: resolve(downloads), eventsEnabled: true });
    await task({ send, evaluate, wait, click, origin, errors, waitForDownload });
    assert.deepEqual(errors, [], "Browser runtime errors");
  } finally {
    stopped = true; clearTimeout(watchdog); abort.abort(); fail(new Error("Source browser cleanup")); socket?.close();
    if (chrome?.pid && chrome.exitCode === null && chrome.signalCode === null) {
      const exited = new Promise(done => chrome.once("exit", done));
      chrome.kill("SIGKILL");
      await Promise.race([exited, delay(3000, undefined, { ref: false })]); // the rest of the 3 s does not keep this process
    }
    chrome?.stderr.destroy(); // Chrome's updater can outlive it and would keep this process waiting
    server?.closeAllConnections(); if (server) await new Promise((done) => server.close(done));
    if (profile) await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    process.off("exit", abandon);
  }
}
