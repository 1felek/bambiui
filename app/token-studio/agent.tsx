"use client";
import { useSyncExternalStore } from "react";
import { decode, encode } from "./core.ts";
import { addSystem, openedSystem, patchSystem } from "./store";
import styles from "./studio.module.css";

/**
 * The studio's side of `bambiui mcp`, for the reader's own AI agent. The agent's server runs on their computer (cli/bridge.ts)
 * and opens the studio with its port and key after the #, which browsers send to no one. Nothing is contacted before the
 * reader agrees. Then this tab asks that server for a command, carries it out, and asks again with the result.
 */
type Link = { port: string; key: string };
type Status = "ask" | "connecting" | "on" | "lost" | "replaced";
const linkKey = "bambiui.token-studio.agent.v1";

function parseLink(text: string | null): Link | null {
  const match = /^(\d{1,5})\.([\w-]{16,64})$/.exec(text ?? "");
  return match && { port: match[1], key: match[2] };
}

/** Kept for this tab while connected, so a reload connects again without asking. */
const remember = (link: Link | null) => {
  try { if (link) sessionStorage.setItem(linkKey, `${link.port}.${link.key}`); else sessionStorage.removeItem(linkKey); } catch { /* storage is blocked */ }
};
const remembered = () => { try { return parseLink(sessionStorage.getItem(linkKey)); } catch { return null; } };

type Command = { type?: unknown; changes?: unknown; name?: unknown; code?: unknown };
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The command comes from outside, so the store and `decode` check every part of it, as they do for a pasted design. */
function carryOut(command: Command, say: (text: string) => void) {
  let changed: string[] | undefined;
  if (command.type === "patch") {
    changed = patchSystem(command.changes);
    if (changed.length) say(`changed ${changed.length === 1 ? changed[0].split(":")[0] : plural(changed.length, "value")}`);
  } else if (command.type === "create") {
    const name = typeof command.name === "string" ? command.name.trim().slice(0, 60) : "";
    say(`created “${addSystem(name || undefined, decode(String(command.code)))}”`);
  } else if (command.type !== "read") throw new Error("This studio does not know that command. Reload it, or use npx bambiui@latest.");
  const { name, design } = openedSystem();
  return { name, code: encode(design), changed };
}

async function serve({ port, key }: Link, signal: AbortSignal, on: (status: Status) => void, say: (text: string) => void) {
  const tab = Math.random().toString(36).slice(2);
  let done: object | undefined, connected = false, failures = 0;
  while (!signal.aborted) {
    try {
      // By number: browsers treat 127.0.0.1 as local without asking a name server.
      const response = await fetch(`http://127.0.0.1:${port}/`, {
        method: "POST", signal, credentials: "omit", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ tab, hello: !connected, done }),
      });
      if (response.status === 409) return on("replaced");
      if (!response.ok) return on("lost");
      done = undefined;
      failures = 0;
      if (!connected) { connected = true; on("on"); }
      if (response.status === 204) continue;
      const { id, command } = await response.json() as { id: number; command: Command };
      try { done = { id, reply: carryOut(command, say) }; } catch (error) { done = { id, error: (error as Error).message }; }
    } catch {
      if (signal.aborted) return;
      if (!connected || ++failures > 3) return on("lost");
      await new Promise(wake => setTimeout(wake, 500));
    }
  }
}

type State = { link: Link | null; status: Status; last: string };
const none: State = { link: null, status: "ask", last: "" };
let state = none, stop: AbortController | null = null;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(notify => notify()); };

function connect(link: Link) {
  stop?.abort();
  const { signal } = stop = new AbortController();
  set({ link, status: "connecting", last: "" });
  void serve(link, signal, status => {
    if (signal.aborted) return;
    remember(status === "on" ? link : null);
    set({ status });
  }, last => set({ last }));
}

function close() {
  stop?.abort();
  remember(null);
  set(none);
}

/** Takes a link out of the address: the key does not belong in one that is copied. */
function readAddress() {
  const link = location.hash.startsWith("#agent=") ? parseLink(location.hash.slice(7)) : null;
  if (!link) return false;
  history.replaceState(null, "", location.pathname + location.search);
  stop?.abort();
  set({ link, status: "ask", last: "" });
  return true;
}

/** Connected only while the bar is on screen, so an agent never works unseen. */
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    addEventListener("hashchange", readAddress);
    const before = readAddress() ? null : remembered();
    if (before) connect(before);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    removeEventListener("hashchange", readAddress);
    stop?.abort();
    if (state.status !== "ask") state = none; // a question not answered yet stays
  };
}

export function AgentBar() {
  const { link, status, last } = useSyncExternalStore(subscribe, () => state, () => none);
  if (!link) return null;
  const text = {
    ask: "An AI agent on this computer wants to see and change your design systems. Connect only if you asked it to.",
    connecting: "Connecting to your agent. Your browser may ask to allow access to this device.",
    on: last ? `Agent connected. It ${last}.` : "Agent connected. You can undo what it changes.",
    lost: "No connection to the agent. It may have stopped, or this browser blocks local connections, as Safari can.",
    replaced: "The agent is now connected to another studio tab.",
  }[status];
  return <div className={styles.agent} role="region" aria-label="AI agent">
    <p role="status">{text}</p>
    {(status === "ask" || status === "lost") && <button type="button" className={`${styles.btn} ${styles.main}`} onClick={() => connect(link)}>{status === "ask" ? "Connect" : "Try again"}</button>}
    <button type="button" className={styles.btn} onClick={close}>{status === "ask" ? "Not now" : status === "on" || status === "connecting" ? "Disconnect" : "Close"}</button>
  </div>;
}
