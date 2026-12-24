"use client";
import Link from "next/link";
import { useState } from "react";
import { captureLocalRecovery, LocalRecoveryError } from "./raw-recovery";
import page from "../../token-studio/studio.module.css";
import styles from "./recovery.module.css";

function download() {
  const url = URL.createObjectURL(new Blob([captureLocalRecovery(localStorage)], { type: "application/json" }));
  Object.assign(document.createElement("a"), { href: url, download: "bambiui-local-recovery.json" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Recovery({ fontClassName }: { fontClassName: string }) {
  const [message, setMessage] = useState<{ text: string; failed?: boolean }>({ text: "" });
  const save = () => {
    try {
      download();
      setMessage({ text: "Download started. Your saved data is still in this browser." });
    } catch (error) {
      const reason = error instanceof LocalRecoveryError ? error.message : "This browser did not allow reading its storage or downloading a file. No file was created.";
      setMessage({ text: `${reason} Your saved data was not changed.`, failed: true });
    }
  };
  return <main className={`${page.page} ${styles.recovery} ${fontClassName}`}>
    <h1>Recover saved browser data</h1>
    <p>Earlier versions of bambiui saved Systems, Projects, Pages, workspaces and roadmap suggestions in your browser. Those editors are gone, but the data is not: download it here as one JSON file.</p>
    <p>The file holds the raw records from this browser only. Nothing is uploaded, changed or deleted, and the token studio can&apos;t open the file.</p>
    <p><button type="button" className={`${page.btn} ${page.main}`} onClick={save}>Download saved data</button></p>
    <p role={message.failed ? "alert" : "status"}>{message.text}</p>
    <p><Link href="/">Back to bambiui</Link></p>
  </main>;
}
