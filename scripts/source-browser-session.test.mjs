import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { waitForPageTarget, waitUntil } from "./source-browser-session.mjs";

async function debuggingEndpoint(t, respond) {
  const profile = await mkdtemp(join(tmpdir(), "bambiui-cdp-startup-"));
  let requests = 0;
  const server = createServer((request, response) => {
    assert.equal(request.url, "/json/list");
    respond(response, ++requests, `ws://127.0.0.1:${server.address().port}`);
  });
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await rm(profile, { recursive: true, force: true });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  await writeFile(join(profile, "DevToolsActivePort"), `${server.address().port}\n/devtools/browser/fixture`);
  return { profile, requests: () => requests, port: server.address().port };
}

test("an open Chromium debugger can publish a usable page target later", async t => {
  const endpoint = await debuggingEndpoint(t, (response, requests, ws) => {
    const snapshots = [
      [],
      [{ type: "worker", webSocketDebuggerUrl: `${ws}/devtools/page/worker` },
        { type: "page" }, { type: "page", webSocketDebuggerUrl: "not a URL" },
        { type: "page", webSocketDebuggerUrl: "ws://127.0.0.1:1/devtools/page/wrong-port" }],
      [{ type: "page", webSocketDebuggerUrl: `${ws}/devtools/page/ready` }],
    ];
    response.end(JSON.stringify(snapshots[requests - 1]));
  });
  const url = await waitForPageTarget({ profile: endpoint.profile, signal: t.signal, timeout: 2500 });
  assert.equal(url, `ws://127.0.0.1:${endpoint.port}/devtools/page/ready`);
  assert.equal(endpoint.requests(), 3);
});

test("a live debugger endpoint without a page times out with the startup diagnostic", async t => {
  const endpoint = await debuggingEndpoint(t, response => response.end("[]"));
  await assert.rejects(waitForPageTarget({ profile: endpoint.profile, signal: t.signal, timeout: 500 }), {
    message: `Chromium startup timed out after 500ms waiting for a page target with a debugger WebSocket URL at http://127.0.0.1:${endpoint.port}/json/list`,
  });
  assert.ok(endpoint.requests() > 0, "the debugging endpoint was reached");
});

test("browser termination cancels an in-flight target lookup with the original reason", async t => {
  const terminated = new AbortController();
  const reason = new Error("Chromium exited (SIGTERM)");
  const endpoint = await debuggingEndpoint(t, () => terminated.abort(reason));
  await assert.rejects(waitForPageTarget({ profile: endpoint.profile, signal: terminated.signal }), error => error === reason);
  assert.equal(endpoint.requests(), 1);
});

test("unexpected debugger HTTP errors fail without retrying", async t => {
  const endpoint = await debuggingEndpoint(t, response => response.writeHead(500).end());
  await assert.rejects(waitForPageTarget({ profile: endpoint.profile, signal: t.signal }), /returned HTTP 500/);
  assert.equal(endpoint.requests(), 1);
});

const gone = () => Promise.reject(new Error("Inspected target navigated or closed"));

test("a wait asks the next page when the one it asked was replaced", async () => {
  const answers = [gone, () => Promise.reject(new Error("Execution context was destroyed.")), async () => false, async () => true];
  await waitUntil(() => answers.shift()(), "ready", { until: Date.now() + 5000 });
  assert.equal(answers.length, 0);
});

test("a wait for a page that never comes back fails at its time limit", async () => {
  const start = Date.now();
  await assert.rejects(waitUntil(gone, "ready", { until: start + 300 }), { message: "Wait timed out: ready (Inspected target navigated or closed)" });
  assert.ok(Date.now() - start >= 300);
});

test("a wait passes on every other error at once", async () => {
  let asked = 0;
  await assert.rejects(waitUntil(() => { asked++; return Promise.reject(new Error("Source browser unavailable")); }, "ready", { until: Date.now() + 5000 }), { message: "Source browser unavailable" });
  await assert.rejects(waitUntil(() => { asked++; return true; }, "ready", { until: Date.now() + 5000, errors: ["boom"] }), /Browser runtime errors/);
  assert.equal(asked, 1);
});
