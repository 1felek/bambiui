// The official MCP SDK clients against the built server. The SDK is not a dependency of this repository; install it elsewhere first.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { bin, load, project, setHeight, sleep } from "./lib.mjs";

const packages = join(process.argv[3] ?? "", "node_modules/@modelcontextprotocol");
if (!process.argv[3] || !existsSync(packages)) {
  console.error("Usage: node sdk.mjs <path of a bambiui clone> <folder with @modelcontextprotocol/sdk and /client installed>");
  process.exit(2);
}
const from = path => import(pathToFileURL(join(packages, path)).href);
const [one, oneStdio, two, twoStdio] = [await from("sdk/dist/esm/client/index.js"), await from("sdk/dist/esm/client/stdio.js"), await from("client/dist/index.mjs"), await from("client/dist/stdio.mjs")];
const { create, encode, patch } = await load("app/token-studio/core.ts");
const studio = "http://localhost:39117";

async function session(name, { Client }, { StdioClientTransport }, options) {
  const client = new Client({ name: "evidence", version: "1" }, options), first = name.startsWith("1");
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [bin, "mcp", "--no-open", "--studio", studio], cwd: project().dir, stderr: "inherit" }));
  const { tools } = await client.listTools();
  const call = (tool, args, settings) => client.callTool({ name: tool, arguments: args }, ...(first ? [undefined, settings] : [settings]));
  const refused = await call("update_design", { target: "project", changes: {} });
  console.log(`\n${name}: revision ${client.getNegotiatedProtocolVersion?.() ?? "not reported by this client"}, ${tools.length} tools, a refused call is an error result: ${refused.isError}`);

  // A simulated tab that holds the first command, so the next two wait in the server and are given up there.
  const [, port, key] = /#agent=(\d+)\.([\w-]+)/.exec((await call("connect_studio", {})).content[0].text);
  const post = body => fetch(`http://127.0.0.1:${port}/`, { method: "POST", headers: { Origin: studio, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ tab: "t", ...body }) });
  await post({ hello: true });
  const poll = post({}), kept = call("update_design", setHeight(44)), { id, command } = await (await poll).json();
  const stop = new AbortController(), ended = () => "given up by the client";
  const aborted = call("update_design", setHeight(50), { signal: stop.signal }).then(() => "answered", ended);
  const late = call("update_design", setHeight(56), { timeout: 300 }).then(() => "answered", ended);
  await sleep(100);
  stop.abort("cancelled");
  console.log(`aborted: ${await aborted} | timed out: ${await late}`);

  let design = create(), done;
  const ran = [];
  const run = next => { ran.push(next.command.changes.components.button.height); design = patch(design, next.command.changes).design; done = { id: next.id, reply: { name: "A", code: encode(design), changed: [] } }; };
  run({ id, command });
  (async () => { for (;;) { const response = await post({ done }).catch(() => undefined); done = undefined; if (response?.status === 200) run(await response.json()); else if (response?.status !== 204) return; } })();
  await kept;
  await sleep(400);
  console.log(`heights that ran in the studio (44 was kept, 50 aborted, 56 timed out): ${ran.join(", ")}`);
  const begun = Date.now();
  await client.close();
  console.log(`closed: ${Date.now() - begun < 1000 ? "within a second" : `after ${Date.now() - begun} ms`}`);
}
await session("1.x", one, oneStdio);
await session("2.x, default", two, twoStdio);
await session("2.x, auto", two, twoStdio, { versionNegotiation: { mode: "auto" } });
await session("2.x, pinned", two, twoStdio, { versionNegotiation: { mode: { pin: "2026-07-28" } } });
process.exit(0);
