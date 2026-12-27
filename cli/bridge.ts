/**
 * The link between `bambiui mcp` and an open studio tab. The studio has no server and keeps its designs in the browser,
 * so the tab asks this one, on the reader's own machine, for the next command and brings back the result of the last.
 * Only this computer can reach it, only the studio's origin is answered, and only with the key from the link.
 * The studio's side is app/token-studio/agent.tsx.
 */
import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

/** `system` is the one the agent means. The studio refuses when another is open. */
export type Command = { type: "read"; system?: string } | { type: "patch"; changes: unknown; system: string } | { type: "create"; name?: string; code: string };
/** What the studio answers: the open system after the command, and what the command changed. A studio from before CLI 0.5.1 leaves `system`, its id, out. */
/** `unsaved`: the browser could not store the open system. A studio that was loaded before this field existed does not say. */
export type Reply = { name: string; code: string; system?: string; changed?: string[]; unsaved?: boolean };
/** `until` is on the clock of performance.now(), which changes to the time of day do not move. */
type Job = { id: number; until: number; command: Command; done: (error: Error | null, reply?: Reply) => void };
type Message = { tab?: unknown; hello?: unknown; done?: { id?: unknown; error?: unknown; reply?: unknown } };

const limit = 1_000_000;
/** How long a request waits for a command, how long a tab may be silent between two, and how long it may take to answer. */
export const times = { hold: 25_000, silence: 4_000, answer: 15_000 };
/** The tab has to start a command this much before `times.answer` is over, so its answer still arrives. */
const wayBack = 1_000;
const notConnected = "No studio tab is connected. Call connect_studio.";

async function body(request: IncomingMessage): Promise<Message | null> {
  let text = "";
  request.setEncoding("utf8");
  for await (const chunk of request) if ((text += chunk).length > limit) return null;
  try { const value = JSON.parse(text); return value !== null && typeof value === "object" ? value : null; } catch { return null; }
}

export class Bridge {
  private key = randomBytes(24).toString("base64url");
  private server: Server | null = null;
  private tab: string | null = null;
  private seen = 0;
  /** The system this tab was last reported to have open, to the agent. Null when the tab does not say which, undefined when nothing was reported yet. */
  private reported: string | null | undefined;
  private waiting: ServerResponse | null = null;
  private asked = 0;
  private queue: Job[] = [];
  private sent = new Map<number, Job>();
  private next = 1;
  private closed = false;
  private arrivals = new Set<() => void>();
  private studio: URL;
  constructor(studio: string) { this.studio = new URL("/studio", studio); }

  get connected() { return this.tab !== null && (this.waiting !== null || this.sent.size > 0 || Date.now() - this.seen < times.silence); }

  /** Call it when an answer to the agent names the system of this reply, and only then: an agent can't mean one it was not told about. */
  report({ system = null }: { system?: string | null }) { this.reported = system; }

  /** The system a change, or a copy to the project, is meant for. */
  meant() {
    if (!this.connected) throw new Error(notConnected);
    if (this.reported === null) throw new Error("Nothing was changed: this studio tab runs an earlier version, which can't tell which design system is open. Ask the user to reload the tab and to press Connect if it asks. Then read the design with get_design and ask again.");
    if (this.reported === undefined) throw new Error('Nothing was changed: read the open design system first, with get_design or get_component and target "studio". The user can switch systems at any time, so a change or a copy has to follow a read.');
    return this.reported;
  }

  /** Starts listening when needed, and returns the link that connects a studio tab. */
  async link() {
    if (!this.server) {
      const server = createServer((request, response) => { this.answer(request, response).catch(() => response.destroy()); });
      await new Promise<void>((done, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", done); });
      this.server = server;
      if (this.closed) { this.close(); throw new Error("The server is stopping."); }
    }
    return `${this.studio}#agent=${(this.server.address() as AddressInfo).port}.${this.key}`;
  }

  /** True as soon as a tab is connected, false when none came in time. */
  async arrival(ms: number) {
    if (this.connected) return true;
    return new Promise<boolean>(done => {
      const finish = () => { clearTimeout(timer); this.arrivals.delete(finish); done(this.connected); };
      const timer = setTimeout(finish, ms);
      this.arrivals.add(finish);
    });
  }

  /** A command that is still queued when `signal` aborts is dropped. One the tab has already may still run there. */
  send(command: Command, signal: AbortSignal) {
    return new Promise<Reply>((resolve, reject) => {
      if (!this.connected) { reject(new Error(notConnected)); return; }
      if (signal.aborted) { reject(new Error("Cancelled.")); return; }
      const id = this.next++;
      const job: Job = { id, until: performance.now() + times.answer - wayBack, command, done: (error, reply) => {
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
        this.sent.delete(id);
        this.queue = this.queue.filter(other => other !== job);
        if (error) reject(error); else resolve(reply!);
      } };
      const timer = setTimeout(() => job.done(new Error(`The studio did not answer. Ask the user to bring its tab to the front, then ${this.sent.has(id) ? "check with get_design whether the change arrived" : "ask again: this was not sent, so it did nothing"}.`)), times.answer);
      const cancel = () => { if (this.queue.includes(job)) job.done(new Error("Cancelled.")); };
      signal.addEventListener("abort", cancel);
      this.queue.push(job);
      this.flush();
    });
  }

  close() {
    this.closed = true;
    for (const job of [...this.queue, ...this.sent.values()]) job.done(new Error("The server is stopping."));
    for (const finish of [...this.arrivals]) finish();
    this.server?.close();
    this.server?.closeAllConnections();
  }

  private flush() {
    if (!this.waiting || !this.queue.length) return;
    const job = this.queue.shift()!;
    this.sent.set(job.id, job);
    // A tab can sleep between its request and this answer. It counts from its own request, so the time this server held that is added.
    this.reply(200, { id: job.id, command: job.command, within: Math.max(0, Math.round(job.until - this.asked)) });
  }

  /** Ends the request the tab has open. */
  private reply(status: number, value?: object) {
    const response = this.waiting;
    this.waiting = null;
    this.seen = Date.now();
    response?.writeHead(status, { "Content-Type": "application/json" }).end(value && JSON.stringify(value));
  }

  private async answer(request: IncomingMessage, response: ServerResponse) {
    response.setHeader("Vary", "Origin");
    response.setHeader("Cache-Control", "no-store");
    const refuse = (status: number) => { response.writeHead(status).end(); };
    if (request.headers.origin !== this.studio.origin) return refuse(403);
    response.setHeader("Access-Control-Allow-Origin", this.studio.origin);
    if (request.method === "OPTIONS") {
      response.writeHead(204, { "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Max-Age": "600" }).end();
      return;
    }
    if (request.method !== "POST") return refuse(405);
    if (request.headers.authorization !== `Bearer ${this.key}`) return refuse(401);
    const message = await body(request);
    if (!message || typeof message.tab !== "string") return refuse(400);

    // The newest tab takes over. The one before is told, instead of both getting every other command.
    if (message.hello === true && message.tab !== this.tab) {
      this.reply(409);
      for (const job of [...this.sent.values()]) job.done(new Error("Another studio tab took over. Check with get_design whether the change arrived."));
      for (const job of this.queue) job.done(new Error("Another studio tab took over before this was sent to the studio, so it did nothing. Read the design with get_design, then ask again."));
      this.tab = message.tab;
      this.reported = undefined;
    }
    if (message.tab !== this.tab) return refuse(409);
    this.seen = Date.now();
    if (message.hello === true) { // answered at once, so the tab can say it is connected
      response.writeHead(204).end();
      for (const finish of [...this.arrivals]) finish();
      return;
    }
    const { done } = message, job = this.sent.get(done?.id as number);
    if (done && job) {
      const reply = done.reply as Reply | undefined;
      if (typeof done.error === "string") job.done(new Error(done.error));
      else if (typeof reply?.name === "string" && typeof reply.code === "string") job.done(null, { name: reply.name, code: reply.code, system: typeof reply.system === "string" ? reply.system : undefined, changed: Array.isArray(reply.changed) ? reply.changed.map(String) : undefined, unsaved: reply.unsaved === true });
      else job.done(new Error("The studio sent an answer this version does not understand. Use npx bambiui@latest."));
    }

    this.reply(204); // a request this tab left open
    if (response.destroyed) return;
    this.waiting = response;
    this.asked = performance.now();
    const timer = setTimeout(() => { if (this.waiting === response) this.reply(204); }, times.hold);
    response.on("close", () => { clearTimeout(timer); if (this.waiting === response) { this.waiting = null; this.seen = Date.now(); } });
    this.flush();
  }
}
