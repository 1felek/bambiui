"use client";

import { useMemo, useState } from "react";
import { Button } from "../controls";
import type { FoundationDocument } from "../foundation/schema";
import shared from "../studio.module.css";
import { componentArtifacts, foundationArtifacts, type Artifact } from "./artifacts";
import styles from "./export.module.css";

function ExportFile({ file, label, download }: {
  file: Artifact;
  label: string;
  download: (text: string, filename: string, mime: string) => void;
}) {
  const [feedback, setFeedback] = useState("");
  return <section className={styles.file}>
    <h3>{label}</h3>
    <code>{file.filename}</code>
    <div className={styles.actions}>
      <Button type="button" onClick={async () => {
        try { await navigator.clipboard.writeText(file.text); setFeedback(`Copied ${file.filename}.`); }
        catch { setFeedback("Could not copy automatically. Select the file text below or download it."); }
      }}>Copy {label}</Button>
      <Button type="button" onClick={() => download(file.text, file.filename, file.mime)}>Download {label}</Button>
    </div>
    <p role="status">{feedback}</p>
    <details><summary>View {label}</summary>
      <label className={shared.field}>{label} text<textarea readOnly rows={7} value={file.text} /></label>
    </details>
  </section>;
}

export function ExportPanel({ foundation, selection, ready, download }: {
  foundation: FoundationDocument;
  selection?: Omit<Parameters<typeof componentArtifacts>[0], "foundation">;
  ready: boolean;
  download: (text: string, filename: string, mime: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const files = useMemo(() => {
    if (!open || !ready) return null;
    return { foundation: foundationArtifacts(foundation), component: selection && componentArtifacts({ ...selection, foundation }) };
  }, [open, ready, foundation, selection]);
  return <details className={`${shared.fields} ${styles.panel}`} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Standalone exports</summary>
    <p>Download foundation tokens or the selected specimen’s CSS and native example. Playground values are never included.</p>
    {!ready && <p>Preparing the workspace…</p>}
    {files && <div className={styles.files}>
      <ExportFile file={files.foundation.css} label="Foundation CSS" download={download} />
      <ExportFile file={files.foundation.json} label="Foundation JSON" download={download} />
      {files.component ? <>
        <ExportFile key={files.component.css.filename} file={files.component.css} label="Component CSS" download={download} />
        <ExportFile key={files.component.tsx.filename} file={files.component.tsx} label="Native TSX" download={download} />
      </> : <p>No standalone native example is available for this selection.</p>}
    </div>}
  </details>;
}
