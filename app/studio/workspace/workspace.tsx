"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { nativeLibraryPins } from "../catalog/pins";
import { StudioRecoveryLink } from "../compatibility/studio-recovery-link";
import { Button } from "../controls";
import { ExportPanel } from "../export/export-panel";
import { resolveFoundation, tokenToCss, type FoundationMode } from "../foundation/resolve";
import type { FoundationDomain } from "../foundation/schema";
import { ComponentInspector } from "../inspector/inspector";
import { baseBindings } from "../preview/base-bindings";
import { availableNativePreviews, createBindingRegistry } from "../preview/binding";
import { NativePreview } from "../preview/native-preview";
import { NativePlayground } from "../preview/playground";
import { validateNativeMetadata } from "../style/metadata";
import shared from "../studio.module.css";
import { workspaceCatalog } from "./catalog-selection";
import { maxWorkspaceJsonLength } from "./document";
import { domainLabels, domains, FoundationEditor } from "./foundation-editor";
import { createWorkspaceSession } from "./session";
import styles from "./workspace.module.css";

const library = "base-ui";
const pin = nativeLibraryPins[library];
const registry = createBindingRegistry(baseBindings);

const statusLabels = {
  loading: "Checking local storage…",
  empty: "No saved workspace yet. Edits will save in this browser.",
  saved: "Design saved in this browser.",
  invalid: "The saved workspace is incompatible or damaged. It has not been changed. Edits are in memory only.",
  "read-failed": "Could not read local storage. Edits are in memory only. Reload to retry reading storage.",
  "write-failed": "Could not save to local storage. Export your changes or retry saving.",
  conflict: "The stored workspace changed elsewhere. Your edits are in memory only. Export them before reloading to inspect the stored workspace.",
  unsaved: "The damaged record was removed. Your design is in memory only until you save it.",
} as const;

function download(text: string, filename: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Workspace({ inventory, descriptors }: { inventory: Parameters<typeof workspaceCatalog>[0]; descriptors: unknown }) {
  const [metadata] = useState(() => validateNativeMetadata(descriptors));
  const [session] = useState(() => createWorkspaceSession(metadata, () => window.localStorage));
  const { document, canUndo, canRedo, persistence } = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getServerSnapshot);
  const { foundation, styles: overrides } = document;
  const resolved = useMemo(() => resolveFoundation(foundation), [foundation]);
  const catalog = useMemo(() => workspaceCatalog(inventory, availableNativePreviews(metadata, registry), library), [inventory, metadata]);
  const available = catalog.filter(entry => entry.available);
  const unavailable = catalog.filter(entry => !entry.available);
  const [componentId, setComponentId] = useState("");
  const selected = available.find(entry => entry.id === componentId) ?? available[0];
  const [domain, setDomain] = useState<FoundationDomain>("color");
  const [mode, setMode] = useState<FoundationMode>("light");
  const [editorRevision, setEditorRevision] = useState(0);
  const [json, setJson] = useState("");
  const [importFeedback, setImportFeedback] = useState<{ error: boolean; text: string }>();
  const ready = persistence.status !== "loading";
  const discardDrafts = () => setEditorRevision(value => value + 1);
  function importDesign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      session.importJson(json);
      discardDrafts();
      setImportFeedback({ error: false, text: "Design imported." });
      setJson("");
    } catch (error) {
      setImportFeedback({ error: true, text: error instanceof Error ? error.message : "Invalid workspace JSON." });
    }
  }
  return <div className={shared.shell}>
    <a className={shared.skip} href="#workspace-main">Skip to Studio</a>
    <header className={shared.header}>
      <Link className={shared.brand} href="/">bambiui</Link>
      <StudioRecoveryLink />
    </header>
    <main id="workspace-main" tabIndex={-1} className={`${shared.main} ${styles.main}`}>
      <p className={shared.kicker}>Local workspace · {pin.package}@{pin.version}</p>
      <h1>Base UI Studio</h1>
      <p>Edit one shared foundation and try it on native Base UI components.</p>
      <div className={styles.actions} aria-label="Design history" role="group">
        <Button type="button" disabled={!ready || !canUndo} onClick={() => { session.undo(); discardDrafts(); }}>Undo</Button>
        <Button type="button" disabled={!ready || !canRedo} onClick={() => { session.redo(); discardDrafts(); }}>Redo</Button>
        <Button type="button" disabled={!ready} onClick={() => { session.edit({ kind: "reset-document" }); discardDrafts(); }}>Reset foundation</Button>
        <Button type="button" disabled={!ready || !overrides.overrides.length} onClick={() => { session.resetStyles(); discardDrafts(); }}>Clear style overrides</Button>
      </div>
      <p role="status">{statusLabels[persistence.status]} {persistence.message}</p>
      {(persistence.status === "write-failed" || persistence.status === "unsaved") && <Button type="button" onClick={session.save}>Save design locally</Button>}
      {persistence.recoverable && <div className={styles.actions}>
        <Button type="button" onClick={() => {
          const raw = session.recoveryCopy();
          if (typeof raw === "string") download(raw, "bambiui-workspace-recovery.txt", "text/plain");
        }}>Download stored record</Button>
        <Button type="button" onClick={() => {
          if (window.confirm("Remove the incompatible workspace record from this browser? This does not delete legacy data or your current edits.")) session.removeInvalidRecord();
        }}>Remove incompatible record</Button>
      </div>}
      <div className={styles.columns}>
        <section className={shared.fields} aria-labelledby="workspace-foundations">
          <h2 id="workspace-foundations">Foundations</h2>
          <div className={styles.actions} role="group" aria-label="Foundation domain">
            {domains.map(item => <Button type="button" key={item} aria-pressed={item === domain} onClick={() => setDomain(item)}>{domainLabels[item]}</Button>)}
          </div>
          <fieldset className={styles.fields} disabled={!ready}>
            <legend>{domainLabels[domain]} tokens</legend>
            <FoundationEditor key={`${domain}/${editorRevision}`} {...{ domain, foundation, resolved, mode }} onEdit={session.edit} />
            <Button type="button" onClick={() => { session.edit({ kind: "reset-domain", domain }); discardDrafts(); }}>Reset {domainLabels[domain]} domain</Button>
          </fieldset>
        </section>
        <section className={shared.fields} aria-labelledby="workspace-catalog">
          <h2 id="workspace-catalog">Base UI catalog</h2>
          <p>{catalog.length} eligible families · {available.length} available previews · {unavailable.length} unavailable</p>
          <div className={styles.actions} role="group" aria-label="Preview mode">
            <Button type="button" aria-pressed={mode === "light"} onClick={() => setMode("light")}>Light</Button>
            <Button type="button" aria-pressed={mode === "dark"} onClick={() => setMode("dark")}>Dark</Button>
          </div>
          {selected && <>
            <label className={shared.field}>Native specimen<select value={selected.id} onChange={event => setComponentId(event.target.value)}>
              {available.map(entry => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
            </select></label>
            <NativePlayground key={selected.id} selection={[metadata, registry, library, selected.id]}>{playground => <div id="workspace-preview" tabIndex={-1} className={styles.stage} style={{
                          background: resolved.get("color.background", mode).value,
                          color: resolved.get("color.foreground", mode).value,
                          borderRadius: tokenToCss(resolved.get("shape.lg", mode)),
                          fontWeight: tokenToCss(resolved.get("typography.fontWeight", mode)),
                          letterSpacing: tokenToCss(resolved.get("typography.letterSpacing", mode)),
                        }}>
              <NativePreview {...{ metadata, registry, library, foundation, mode }} component={selected.id} overrides={overrides} playground={playground} />
            </div>}</NativePlayground>
            <a className={styles.jump} href="#workspace-inspector">Customize this specimen</a>
          </>}
          <details>
            <summary>Unavailable families ({unavailable.length})</summary>
            <ul>{unavailable.map(entry => <li key={entry.id}>{entry.docs ? <a href={entry.docs}>{entry.name}</a> : entry.name} — {entry.coverage === "discovered" ? "Discovered only" : "No available preview"}</li>)}</ul>
          </details>
          <p>Preview availability is not full component acceptance.</p>
        </section>
      </div>
      {selected && <ComponentInspector key={selected.id} metadata={metadata} library={library} component={selected.id}
        foundation={resolved} overrides={overrides} previewMode={mode} ready={ready} revision={editorRevision}
        onSave={session.setOverride} onReset={session.resetOverride} />}
      <ExportPanel foundation={foundation} ready={ready} download={download}
        selection={selected && { metadata, registry, library, component: selected.id, overrides }} />
      <details className={shared.fields}>
        <summary>Design JSON</summary>
        <p>Export the authored design or paste a workspace JSON document to import it. Import replaces the current design and can be undone.</p>
        <Button type="button" disabled={!ready} onClick={() => download(session.exportJson(), "bambiui-workspace.json")}>Download design JSON</Button>
        <form className={styles.fields} onSubmit={importDesign}>
          <label className={shared.field}>Workspace JSON<textarea rows={5} maxLength={maxWorkspaceJsonLength} value={json} onChange={event => { setJson(event.target.value); setImportFeedback(undefined); }} /></label>
          <Button type="submit" disabled={!ready || !json.trim()}>Import design</Button>
          {importFeedback && <p role={importFeedback.error ? "alert" : "status"}>{importFeedback.text}</p>}
        </form>
      </details>
    </main>
  </div>;
}
