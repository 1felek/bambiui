"use client";

import { useState } from "react";
import Link from "next/link";
import { captureLocalRecovery, LocalRecoveryError } from "./compatibility/raw-recovery";
import styles from "./project-suspended.module.css";

export function ProjectSuspended() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  function downloadRecovery() {
    let url: string | undefined;
    try {
      const raw = captureLocalRecovery(window.localStorage);
      url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "bambiui-local-recovery.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setError(false);
      setMessage("Local recovery download requested. Only stored records are included; this is not an atomic or complete backup of open tabs.");
    } catch (error) {
      setError(true);
      setMessage(error instanceof LocalRecoveryError
        ? `${error.message} No stored records were changed. Retry without clearing your data.`
        : "Local recovery could not be downloaded because storage or the download is unavailable. No partial backup was created and no stored records were changed. Retry without clearing your data.");
    } finally {
      if (url) { const captured = url; setTimeout(() => URL.revokeObjectURL(captured), 1000); }
    }
  }
  return <main className={styles.screen}>
    <section className={styles.panel} aria-labelledby="recovery-title">
      <p className={styles.brand}>bambiui</p>
      <h1 id="recovery-title">Local data recovery</h1>
      <p>Page authoring is retired. Existing local System, Project and Page records have not been removed or migrated.</p>
      <Link className={styles.link} href="/colors" prefetch={false}>Open foundation studio</Link>
      <p>Download raw stored Project, legacy page-editor and System records from this browser only. Nothing is uploaded or written to storage. This recovery file is not a supported import or portable Project bundle.</p>
      <p>Unsaved work and history in other tabs cannot be read here. Export unsaved work in old authoring tabs before reloading them. Stored-record checks are best effort, not an atomic multi-tab backup.</p>
      <p>Recovery is limited to 1,005 matching records, 8 MiB per key and value combined, and 64 MiB for the file. Roadmap suggestions, unrelated keys and the bare Project document prefix are excluded. If recovery fails, inspect stored values in your browser’s developer tools without editing or clearing them.</p>
      <button className={styles.download} type="button" onClick={downloadRecovery}>Download local recovery data</button>
      <p role={error ? "alert" : "status"} className={styles.status}>{message}</p>
    </section>
  </main>;
}
