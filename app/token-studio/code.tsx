"use client";
import { useEffect, useState } from "react";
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

/** Text to copy, such as a command or a file. */
export function Code({ label, children }: { label: string; children: string }) {
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), 1800);
    return () => clearTimeout(timer);
  }, [note]);
  return <div className={styles.code}>
    <pre tabIndex={0} aria-label={label}>{children}</pre>
    <button type="button" aria-label={`Copy ${label}`} onClick={() => navigator.clipboard.writeText(children).then(() => setNote("Copied"), () => setNote("Copy failed"))}>{note || "Copy"}</button>
    <span className={page.hidden} role="status">{note}</span>
  </div>;
}
