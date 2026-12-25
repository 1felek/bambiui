// The built MCP server with a hand-written client and simulated studio tabs. No browser, no real agent.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { agent, load, oneLine, section, setHeight, sleep } from "./lib.mjs";

const { create, decode, encode, patch } = await load("app/token-studio/core.ts");
const studio = "https://studio.test";

/** Speaks the tab's side of cli/bridge.ts, as app/token-studio/agent.tsx does. */
async function tab(server, name, [, port, key], design = create()) {
  const self = { name, design, ran: [], code: undefined };
  self.post = (body, headers) => fetch(`http://127.0.0.1:${port}/`, {
    method: "POST", body: JSON.stringify({ tab: name, ...body }),
    headers: { Origin: studio, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...headers },
  });
  self.poll = done => self.post({ done });
  self.run = ({ id, command }) => {
    let changed;
    if (command.type === "patch") {
      ({ design: self.design, changed } = patch(self.design, command.changes));
      self.ran.push(...changed);
    }
    if (command.type === "create") self.design = decode(command.code);
    return { id, reply: { name, code: self.code ?? encode(self.design), changed } };
  };
  /** Answers commands until another tab takes over or the server ends. */
  self.serve = async done => {
    for (;;) {
      const response = await self.poll(done).catch(() => undefined);
      done = undefined;
      if (response?.status === 200) done = self.run(await response.json());
      else if (response?.status !== 204) return;
    }
  };
  await self.post({ hello: true });
  return self;
}
const show = ({ failed, text }) => `${failed ? "error" : "ok"}, ${oneLine(text)}`;

await section("BF-03 takeover with one sent and one queued command", async () => {
  const server = agent(studio), link = await server.link(), first = await tab(server, "System A", link);
  const waiting = first.poll();
  const sent = server.call("update_design", setHeight(44)), queued = server.call("update_design", setHeight(50));
  await waiting;
  await sleep(100);
  const second = await tab(server, "System B", link);
  second.serve();
  console.log(`sent: ${show(await sent)}`);
  console.log(`queued: ${show(await queued)}`);
  console.log(`ran in the new tab: ${second.ran}`);
  server.stop();
});

await section("BF-11 cancelled calls", async () => {
  const server = agent(studio), busy = await tab(server, "A", await server.link()), waiting = busy.poll();
  const kept = server.begin("update_design", setHeight(44));
  const cancelled = [server.begin("update_design", setHeight(50)), server.begin("create_design", { target: "project", from: "studio" })];
  const command = await (await waiting).json();
  for (const { id } of cancelled) server.cancel(id);
  await sleep(200);
  busy.serve(busy.run(command));
  console.log(`first call: ${show(await kept.answer)}`);
  await sleep(500);
  console.log(`ran in the studio, the second was cancelled: ${busy.ran.join(", ")}`);
  console.log(`bambiui.json written by the cancelled copy: ${existsSync(join(server.dir, "bambiui.json"))}`);
  server.stop();
});

await section("BF-13 reply from a newer studio", async () => {
  const server = agent(studio), newer = await tab(server, "A", await server.link());
  newer.code = `bui1_${Buffer.from(JSON.stringify({ f: {}, c: { calendar: { size: 3 } } })).toString("base64url")}`;
  newer.serve();
  console.log(`answer: ${show(await server.call("update_design", setHeight(44)))}`);
  console.log(`ran in the studio: ${newer.ran}`);
  server.stop();
});

await section("BF-42 the key after the tab has left", async () => {
  const server = agent(studio), link = await server.link();
  await tab(server, "A", link);
  const begun = Date.now(), answer = await server.call("get_design", { target: "studio" });
  console.log(`call right after the tab left: ${show(answer)} (after ${Math.round((Date.now() - begun) / 1000)} s)`);
  console.log(`same key again: HTTP ${(await (await tab(server, "B", link)).post({ hello: true })).status}`);
  server.stop();
});

await section("BF-43 BF-45 protocol", async () => {
  const server = agent(studio);
  const { result } = await server.ask("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "evidence", version: "1" } });
  console.log(`initialize with 2025-03-26: agrees to ${result.protocolVersion}`);
  server.raw('[{"jsonrpc":"2.0","id":"batch","method":"ping"}]');
  await sleep(300);
  console.log(`batch: ${JSON.stringify(server.stray[0]?.error)}`);
  const { result: { tools } } = await server.ask("tools/list", {});
  console.log(`update_design annotations: ${JSON.stringify(tools.find(({ name }) => name === "update_design").annotations)}`);
  server.stop();
});

await section("BF-44 a line separator in a value", async () => {
  const server = agent(studio);
  const answer = server.call("create_design", { target: "project", from: "defaults", name: "x\u2028y" }).then(show);
  console.log(`answer: ${await Promise.race([answer, sleep(3000).then(() => "none in 3 s")])}`);
  server.stop();
});

/* ---------- for the claims in baseline.md ---------- */

await section("bridge requests that are refused", async () => {
  const server = agent(studio), link = await server.link(), page = await tab(server, "A", link);
  const status = async headers => (await page.post({ hello: true }, headers)).status;
  console.log(`right origin and key: ${await status({})}`);
  console.log(`foreign origin: ${await status({ Origin: "https://evil.test" })} | null origin: ${await status({ Origin: "null" })}`);
  const [, port, key] = link;
  const bare = await fetch(`http://127.0.0.1:${port}/`, { method: "POST", body: "{}", headers: { Authorization: `Bearer ${key}` } });
  console.log(`no origin: ${bare.status} | wrong key: ${await status({ Authorization: "Bearer x" })}`);
  server.stop();
});
process.exit(0);
