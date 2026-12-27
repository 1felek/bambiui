"use client";
import { useEffect, useId, useRef, useState } from "react";
import page from "./studio.module.css";
import styles from "./code.module.css";

/** These add the MCP server to the reader's agent. On the landing page, in the docs and in the studio. */
export const agentCommand = "claude mcp add bambiui -- npx -y bambiui@latest mcp";
export const codexCommand = "codex mcp add bambiui -- npx -y bambiui@latest mcp";
export const agentConfig = `{
  "mcpServers": {
    "bambiui": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "bambiui@latest", "mcp"]
    }
  }
}`;

/** Rejects when the browser refuses, and also when it has no clipboard, as on a page without https. */
export const writeClipboard = async (text: string) => { await navigator.clipboard.writeText(text); };

/** The text of a copy that failed, selected and with the focus in it. A new `attempt` selects it again. */
export function CopyByHand({ text, attempt }: { text: string; attempt: object }) {
  const id = useId(), field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { field.current?.focus(); field.current?.select(); }, [attempt]);
  return <div className={page.byhand}>
    <label htmlFor={id}>Copy failed. Copy the selected text yourself, with Ctrl+C or ⌘C.</label>
    <textarea id={id} ref={field} readOnly rows={3} spellCheck={false} value={text} />
  </div>;
}

/** Text to copy, such as a command or a file. Words with a hyphen, such as `--`, are elements, so that where lines wrap they stay whole. */
export function Code({ label, children }: { label: string; children: string }) {
  const [note, setNote] = useState(""), [failed, setFailed] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), 1800);
    return () => clearTimeout(timer);
  }, [note]);
  return <div className={styles.code}>
    {failed?.text === children ? <CopyByHand text={children} attempt={failed} /> : <pre tabIndex={0} aria-label={label}>{children.split(/(\S+)/).map((part, i) => part.includes("-") ? <span key={i}>{part}</span> : part)}</pre>}
    <button type="button" aria-label={`Copy ${label}`} onClick={() => writeClipboard(children).then(() => { setFailed(null); setNote("Copied"); }, () => { setFailed({ text: children }); setNote("Copy failed"); })}>{note || "Copy"}</button>
    <span className={page.hidden} role="status">{note}</span>
  </div>;
}
