"use client";
import Link from "next/link";
import { useState } from "react";
import { byId, decode, encode, files, groups, list, type Design } from "./core.ts";
import { Segmented } from "./controls";
import { addSystem, edit, isStarter, replaceDesign, show, type OutputFile, useStudio } from "./store";
import styles from "./studio.module.css";

const outputs: [OutputFile, string, string][] = [
  ["css", "bambiui.css", "Tokens and component styles in one file."],
  ["tokens", "tokens.css", "CSS variables only, no styles."],
  ["tsx", "TSX", "Every variant of one component."],
  ["tailwind", "tailwind.css", "Tailwind v4 theme. Use it with bambiui.css."],
  ["json", "bambiui.json", "The editable source. The CLI reads and writes this file."],
  ["dtcg", "tokens.json", "W3C Design Tokens format, for design tools."],
];

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  Object.assign(document.createElement("a"), { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function LoadDesign() {
  const starter = isStarter(useStudio().id);
  const [text, setText] = useState(""), [message, setMessage] = useState("");
  const load = (asNew: boolean) => {
    try {
      const design = decode(text);
      if (asNew) setMessage(`Loaded as “${addSystem("Loaded system", design)}”.`);
      else { replaceDesign(design); setMessage("Design loaded."); }
      setText("");
    }
    catch (error) { setMessage(`Could not load this. Check that you copied the whole code. Details: ${(error as Error).message}`); }
  };
  return <>
    <label htmlFor="import">Load a design code or bambiui.json</label>
    <textarea id="import" className={styles.import} spellCheck={false} value={text} onChange={e => setText(e.target.value)} />
    {!starter && <><button type="button" className={styles.btn} onClick={() => load(false)}>Load</button>{" "}</>}
    <button type="button" className={styles.btn} onClick={() => load(true)}>Load as new system</button>
    <p className={styles.message} role="status">{message}</p>
  </>;
}

function Included({ design }: { design: Design }) {
  const all = list.map(({ id }) => id);
  return <div className={styles.chips}>
    <button type="button" className={styles.btn} onClick={() => edit(d => { d.include = all; })}>Tick all</button>{" "}
    <button type="button" className={styles.btn} onClick={() => edit(d => { d.include = []; })}>Clear all</button>
    {groups.map(([group, ids]) => <div key={group}><h4>{group}</h4>{ids.map(id => <label key={id}>
      <input type="checkbox" checked={design.include.includes(id)} onChange={e => { const on = e.target.checked; edit(d => { d.include = all.filter(other => other === id ? on : d.include.includes(other)); }); }} />
      {byId.get(id)!.name}</label>)}</div>)}
  </div>;
}

export function ExportView({ sources, copy }: { sources: Record<string, string>; copy: (text: string, done: string) => void }) {
  const { design, file, tsx } = useStudio();
  const [, name, hint] = outputs.find(([key]) => key === file)!;
  const text = file === "tsx" ? sources[tsx] : files(design)[file];
  return <section className={styles.export}>
    <div className={styles.pane}>
      <h2>Take it to your project</h2>
      <h3>With the CLI</h3>
      <p className={styles.hint}>Run this in your project folder. It writes <code>bambiui.css</code> with this design and tells you what to import and install.</p>
      <p><button type="button" className={`${styles.btn} ${styles.main}`} onClick={() => copy(`npx bambiui@latest init ${encode(design)}`, "Command copied")}>Copy init command</button></p>
      <p className={styles.hint}>Then <code>npx bambiui add button</code> copies the examples of a component. After a design change, run <code>npx bambiui update</code> with the new design code.</p>
      <h3>With your AI agent</h3>
      <p className={styles.hint}>Your agent can change tokens here while you watch, and write the result to your project. <Link href="/docs#agent">Set it up</Link></p>
      <h3>By hand</h3>
      <ol>
        <li>Install Base UI: <code>npm i @base-ui/react</code>. The interactive Table also needs <code>@tanstack/react-table</code>.</li>
        <li>Save <code>bambiui.css</code> and import it once, in your root layout.</li>
        <li>Add the <code>bui-*</code> classes to the Base UI parts. The TSX tab shows them for each component.</li>
        <li>For dark mode, set <code>data-bui-mode=&quot;dark&quot;</code> on <code>&lt;html&gt;</code>. It also works on one part of the page, but popups render at the end of <code>&lt;body&gt;</code>, so give their <code>Portal</code> a <code>container</code> inside that part.</li>
      </ol>
      <h3>Design code</h3>
      <p className={styles.hint}>The whole design in one line, for the CLI or to load it here again. <Link href="/docs">Read the docs</Link></p>
      <p><button type="button" className={styles.btn} onClick={() => copy(encode(design), "Design code copied")}>Copy design code</button></p>
      <LoadDesign />
      <h3>Components in the output</h3>
      <p className={styles.hint}>A ticked component brings along any it is built on.</p>
      <Included design={design} />
    </div>
    <div className={styles.code}>
      <Segmented label="Output files" options={outputs} value={file} onChange={next => show({ file: next })} />
      <div className={styles.fhead}>
        <p className={styles.hint}>{hint}</p>
        {file === "tsx" && <select className={styles.pick} aria-label="Component" value={tsx} onChange={e => show({ tsx: e.target.value })}>
          {groups.map(([group, ids]) => <optgroup key={group} label={group}>{ids.map(id => <option key={id} value={id}>{byId.get(id)!.name}</option>)}</optgroup>)}
        </select>}
        <button type="button" className={`${styles.btn} ${styles.main}`} onClick={() => copy(text, "Copied")}>Copy</button>
        <button type="button" className={styles.btn} onClick={() => download(file === "tsx" ? `${tsx}.tsx` : name, text)}>Download</button>
      </div>
      <pre tabIndex={0}>{text}</pre>
    </div>
  </section>;
}
