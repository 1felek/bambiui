"use client";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { agentCommand, agentConfig, Code, codexCommand } from "./code";
import { KeepFocus, Segmented } from "./controls";
import { decode, encode } from "./core.ts";
import { PlugIcon } from "./icons";
import { addSystem, openedSystem, patchSystem } from "./store";
import styles from "./studio.module.css";

/**
 * The studio's side of `bambiui mcp`, for the reader's own AI agent. The agent's server runs on their computer (cli/bridge.ts)
 * and opens the studio with its port and key after the #, which browsers send to no one. Nothing is contacted before the
 * reader agrees. Then this tab asks that server for a command, carries it out, and asks again with the result.
 */
type Address = { port: string; key: string };
type Status = "ask" | "connecting" | "on" | "lost" | "replaced";
const linkKey = "bambiui.token-studio.agent.v1";

function parseLink(text: string | null): Address | null {
  const match = /^(\d{1,5})\.([\w-]{16,64})$/.exec(text ?? "");
  return match && { port: match[1], key: match[2] };
}

/**
 * The reader agreed for this tab. `agreed` lasts while they move between pages of the site, and sessionStorage takes it across a reload.
 * A tab opened or copied from this one gets the sessionStorage too, but it is not loaded by a reload, so it asks.
 */
let agreed: Address | null = null;
const remember = (link: Address | null) => {
  agreed = link;
  try { if (link) sessionStorage.setItem(linkKey, `${link.port}.${link.key}`); else sessionStorage.removeItem(linkKey); } catch { /* storage is blocked */ }
};
function remembered() {
  if (agreed) return { link: agreed, ask: false };
  try {
    const link = parseLink(sessionStorage.getItem(linkKey)), loaded = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    // A page that was opened from the studio, reloaded and then left for the studio by a link is no reload of the studio.
    const reloaded = loaded?.type === "reload" && new URL(loaded.name).pathname === location.pathname;
    // Asked once: without this, reloading instead of answering would connect.
    if (!reloaded) sessionStorage.removeItem(linkKey);
    return link && { link, ask: !reloaded };
  } catch { return null; /* storage is blocked */ }
}

type Command = { type?: unknown; system?: unknown; changes?: unknown; name?: unknown; code?: unknown };
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * The command comes from outside, so the store and `decode` check every part of it, as they do for a pasted design.
 * `copies` has the copy that this connection made of a starter. Commands sent before the agent heard of it still name the starter.
 */
function carryOut(command: Command, copies: Map<string, string>, say: (text: string) => void) {
  const system = command.system === undefined ? undefined : String(command.system);
  const meant = system === undefined ? undefined : [system, copies.get(system) ?? system];
  let changed: string[] | undefined;
  if (command.type === "patch") {
    changed = patchSystem(command.changes, meant);
    if (changed.length) say(`changed ${changed.length === 1 ? changed[0].split(":")[0] : plural(changed.length, "value")}`);
  } else if (command.type === "create") {
    const name = typeof command.name === "string" ? command.name.trim().slice(0, 60) : "";
    say(`created “${addSystem(name || undefined, decode(String(command.code)))}”`);
  } else if (command.type !== "read") throw new Error("This studio does not know that command. Reload it, or use npx bambiui@latest.");
  const { id, name, design, unsaved } = openedSystem(command.type === "read" ? meant : undefined);
  if (system !== undefined && system !== id) copies.set(system, id);
  copies.delete(id); // the agent hears that the starter itself is open, so from now on it means that
  return { system: id, name, code: encode(design), changed, unsaved };
}

async function serve({ port, key }: Address, signal: AbortSignal, on: (status: Status) => void, say: (text: string) => void) {
  const tab = Math.random().toString(36).slice(2);
  const copies = new Map<string, string>();
  let done: object | undefined, connected = false, failures = 0;
  while (!signal.aborted) {
    const asked = [Date.now(), performance.now()];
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
      const { id, command, within = Infinity } = await response.json() as { id: number; command: Command; within?: number };
      // The agent gave up on it while this tab slept. Two clocks: the first goes on while the computer sleeps, the second can't be set back.
      if (Math.max(Date.now() - asked[0], performance.now() - asked[1]) > within) { done = { id, error: "The studio tab was asleep and got this too late, so it did nothing. Ask again." }; continue; }
      try { done = { id, reply: carryOut(command, copies, say) }; } catch (error) { done = { id, error: (error as Error).message }; }
    } catch {
      if (signal.aborted) return;
      if (!connected || ++failures > 3) return on("lost");
      await new Promise(wake => setTimeout(wake, 500));
    }
  }
}

/** `last` is what the agent did last, a new object each time, so doing the same again is news too. */
type State = { link: Address | null; status: Status; last: { text: string } | null };
const none: State = { link: null, status: "ask", last: null };
let state = none, stop: AbortController | null = null;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(notify => notify()); };

function connect(link: Address) {
  stop?.abort();
  const { signal } = stop = new AbortController();
  set({ link, status: "connecting", last: null });
  void serve(link, signal, status => {
    if (signal.aborted) return;
    remember(status === "on" ? link : null);
    set({ status, last: status === "on" ? { text: "connected" } : null });
  }, text => set({ last: { text } }));
}

function close() {
  stop?.abort();
  remember(null);
  set(none);
}

function linkIn(url: string) {
  const { hash } = new URL(url);
  return hash.startsWith("#agent=") ? parseLink(hash.slice(7)) : null;
}

/**
 * The last link in the studio's address that nothing read yet. Next.js notes the address when it starts, and writes that one back once the
 * page is ready: a link that came in between is gone from the address by then. This file runs before that write. Once the button is there,
 * `readAddress` takes each link right after this. The event has the address with the link in it, even if the page wrote another one since.
 */
let early: Address | null = null;
const noteEarly = (url: string) => { if (new URL(url).pathname.startsWith("/studio")) early = linkIn(url) ?? early; };
if (typeof window !== "undefined") {
  noteEarly(location.href);
  addEventListener("hashchange", e => noteEarly(e.newURL));
}

/** Takes a link out of the address: the key does not belong in one that is copied. */
function readAddress(e?: HashChangeEvent) {
  const here = linkIn(location.href), link = here ?? (e ? linkIn(e.newURL) : null) ?? early;
  early = null;
  if (!link) return false;
  // The state stays: Next.js keeps there what Back needs to show this page again.
  if (here) history.replaceState(history.state, "", location.pathname + location.search);
  stop?.abort();
  set({ link, status: "ask", last: null });
  return true;
}

/** Connected only while the button that says so is on screen, so an agent never works unseen. */
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    addEventListener("hashchange", readAddress);
    const before = readAddress() ? null : remembered();
    if (before?.ask) set({ link: before.link, status: "ask", last: null });
    else if (before) connect(before.link);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    removeEventListener("hashchange", readAddress);
    stop?.abort();
    if (state.status !== "ask") state = none; // a question not answered yet stays
  };
}

const agents = [["claude", "Claude Code"], ["codex", "Codex"], ["cursor", "Cursor"], ["vscode", "VS Code"]] as const;

/** How to set an agent up. */
function Guide() {
  const [agent, setAgent] = useState<(typeof agents)[number][0]>("claude");
  return <>
    <h2 id="agent-help-title">Use your AI agent</h2>
    <p>Your agent can change this design while you watch, through the bambiui MCP server.</p>
    <ol>
      <li><b>Add the server.</b>
        <Segmented label="Agent" options={agents} value={agent} onChange={setAgent} />
        {agent === "claude" ? <><p>Run this in your project folder:</p><Code label="Claude Code command">{agentCommand}</Code></>
          : agent === "codex" ? <><p>Run this in a terminal:</p><Code label="Codex command">{codexCommand}</Code></>
          : <><p>Save this in your project as <code>{agent === "cursor" ? ".cursor/mcp.json" : ".mcp.json"}</code>:</p><Code label="MCP configuration">{agentConfig}</Code></>}
      </li>
      <li><b>Start a new session and ask.</b> For example: “Open the bambiui studio and make my buttons fully round.”</li>
      <li><b>Choose Connect.</b> The agent opens the studio, which asks you first. You can undo each change, and delete a system it creates.</li>
    </ol>
  </>;
}

const useAgent = () => useSyncExternalStore(subscribe, () => state, () => none);

const plug = () => document.querySelector<HTMLElement>(`.${styles.plug}`), barIs = '[aria-label="AI agent"]', bar = () => document.querySelector<HTMLElement>(barIs);
const afterHelp = (control: Element) => control.closest(`.${styles.help}`) && plug;
const afterBar = (control: Element) => control.closest(barIs) && (() => bar() ?? plug());

/**
 * In the header: says if an agent is connected, and opens the guide, or the connection once there is one.
 * The browser's own popover closes it on Escape or a press outside. `say` shows a short note.
 */
export function AgentButton({ say }: { say: (text: string) => void }) {
  const { status, last } = useAgent(), on = status === "on";
  const label = on ? "Agent connected" : status === "connecting" ? "Connecting" : "Connect agent";
  useEffect(() => { if (last) say(`Agent ${last.text}.`); }, [last, say]);
  return <KeepFocus next={afterHelp}>
    <button type="button" className={styles.plug} data-on={on || undefined} popoverTarget="agent-help" aria-label={label} title={label}><PlugIcon /><span>{label}</span></button>
    <div id="agent-help" popover="auto" className={styles.help} role="dialog" aria-labelledby="agent-help-title">
      {on ? <>
        <h2 id="agent-help-title">Agent connected</h2>
        <p>It works on the design system you have open. You can undo each change, and delete a system it creates.</p>
        {last && <p>Last: {last.text}.</p>}
        <p><button type="button" className={styles.btn} onClick={e => { e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover(); close(); }}>Disconnect</button></p>
      </> : <Guide />}
      <p className={styles.links}><Link href="/docs#agent">Full guide and troubleshooting</Link><Link href="/docs">All docs</Link></p>
    </div>
  </KeepFocus>;
}

/** What needs the reader's answer or attention: the question before connecting, and a connection that failed. */
export function AgentBar() {
  const { link, status } = useAgent();
  // On small screens the page scrolls, but not away from what the reader is using.
  useEffect(() => { if (!document.activeElement?.matches("input, select, textarea, [data-base-ui-portal] *, [aria-label='Design systems'] *")) bar()?.scrollIntoView({ block: "nearest" }); }, [link, status]);
  if (!link || status === "on") return <KeepFocus next={afterBar}>{null}</KeepFocus>;
  const text = {
    ask: "An AI agent on this computer wants to see and change your design systems. Connect only if you asked it to.",
    connecting: "Connecting to your agent. Your browser may ask to allow access to this device.",
    lost: "No connection to the agent. It may have stopped, or this browser blocks local connections, as Safari can.",
    replaced: "The agent is now connected to another studio tab.",
  }[status];
  return <KeepFocus next={afterBar}><div className={styles.agent} role="region" aria-label="AI agent" tabIndex={-1}>
    <p role="status">{text}</p>
    {(status === "ask" || status === "lost") && <button type="button" className={`${styles.btn} ${styles.main}`} onClick={() => connect(link)}>{status === "ask" ? "Connect" : "Try again"}</button>}
    <button type="button" className={styles.btn} onClick={close}>{status === "ask" ? "Not now" : status === "connecting" ? "Cancel" : "Close"}</button>
  </div></KeepFocus>;
}
