"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AgentBar, AgentButton } from "./agent";
import { CopyByHand, writeClipboard } from "./code";
import { byId, contrastRatio, families, groups, list, resolve, stops, type Mode, type Resolved } from "./core.ts";
import { Segmented, useReady } from "./controls";
import { ExportView } from "./export-view";
import { BothIcon, DarkIcon, LightIcon, RedoIcon, UndoIcon } from "./icons";
import { Mark } from "./mark";
import { LiveStyles } from "./live-styles";
import { Stages } from "./preview";
import { firstField, PropertyPanel } from "./property-panel";
import { copiedNote, foundations, isStarter, redo, resetDesign, show, undo, useStudio } from "./store";
import styles from "./studio.module.css";
import { SystemSwitcher, Unsaved } from "./system-switcher";

/** Everything that is typed in has an undo of its own: text, dates and numbers, but not a slider or a checkbox. */
const typedIn = (e: HTMLElement) => e.isContentEditable || e.tagName === "TEXTAREA" || e.tagName === "INPUT" && !/^(range|color|checkbox|radio|file|button|submit|reset|image)$/.test((e as HTMLInputElement).type);
const views = [["design", "Design"], ["export", "Export"]] as const;
const previewModes = [["light", "Light"], ["dark", "Dark"], ["both", "Both"]] as const;
const modeIcons = { light: <LightIcon />, dark: <DarkIcon />, both: <BothIcon /> };
const catalog = groups.map(([group, ids]) => [group, ids.map(id => [id, byId.get(id)!.name] as const)] as const);
const sections = [["Foundations", foundations], ...catalog] as const;

/** Names that hold the text, and whole groups whose own name does. */
function search(text: string) {
  const wanted = text.trim().toLowerCase().replaceAll("-", " "), has = (name: string) => name.toLowerCase().includes(wanted);
  return sections.map(([group, rows]) => [group, has(group) ? rows : rows.filter(([, name]) => has(name))] as const).filter(([, rows]) => rows.length > 0);
}

function Navigation({ sel }: { sel: string }) {
  const [text, setText] = useState("");
  const current = useRef<HTMLButtonElement>(null), found = search(text), searching = text.trim() !== "";
  // Not scrollIntoView: in some versions of Chromium it also makes the next Tab start there, past the skip link.
  useEffect(() => {
    const item = current.current, list = item?.closest("nav");
    if (searching || !item || !list) return;
    const { top, bottom } = item.getBoundingClientRect(), view = list.getBoundingClientRect();
    list.scrollTop += Math.min(0, top - view.top - 96) || Math.max(0, bottom - view.bottom + 24); // clear of the sticky search and heading
  }, [sel, searching]);
  return <nav className={styles.side} aria-label="Foundations and components">
    <div className={styles.search}><input type="search" aria-label="Search components" placeholder="Search" autoComplete="off" spellCheck={false} value={text} onChange={e => setText(e.target.value)}
      onKeyDown={e => {
        if (e.key === "Escape") setText("");
        if (e.key === "Enter" && searching && found.length) show({ sel: found[0][1][0][0] });
      }} /></div>
    {found.map(([group, rows]) => <div className={styles.group} key={group}><h2>{group}</h2>{rows.map(([id, name]) =>
      <button type="button" key={id} ref={id === sel ? current : undefined} aria-current={id === sel || undefined} onClick={() => show({ sel: id })}>{name}</button>)}</div>)}
    <p className={styles.nothing} role="status">{!found.length && "Nothing found"}</p>
  </nav>;
}

function About({ sel, count }: { sel: string; count: number }) {
  const component = byId.get(sel);
  if (!component) return <p>{sel === "color" ? "Click a step to copy its CSS variable" : "Pick one to see its variants"}</p>;
  const docs = component.docs === undefined ? [`https://base-ui.com/react/components/${sel}`, "Base UI docs"] : component.docs;
  return <p>{count} variants{docs && <>, <a href={docs[0]}>{docs[1]}</a></>}</p>;
}

/** Drawn on the background of the previewed mode, not on the studio's own, which follows the system. */
function Palette({ colors, mode, copy }: { colors: Resolved; mode: Mode; copy: (text: string, done: string) => void }) {
  return <div className={styles.palette} data-bui-mode={mode}><div className={styles.families}>
    {families.map(family => <div className={styles.fam} key={family}><span>{family}</span><div>
      {stops.map(stop => {
        const hex = colors.light[`colorScale.${family}.${stop}`], variable = `--bui-color-scale-${family}-${stop}`;
        return <button type="button" key={stop} title={`${family} ${stop}: ${hex}`} aria-label={`${family} ${stop}, ${hex}`}
          style={{ background: hex, color: contrastRatio("#ffffff", hex) > 4.5 ? "#fff" : "#000" }} onClick={() => copy(`var(${variable})`, `${variable} copied`)}>{stop}</button>;
      })}
    </div></div>)}
  </div></div>;
}

/** `sources` are the texts of `components/` by their path, which the TSX output offers. The previews run the examples of that folder. */
export function TokenStudio({ sources, fontClassName }: { sources: Record<string, string>; fontClassName: string }) {
  const { id, design, sel, mode, past, future, copied, news } = useStudio(), ready = useReady();
  const [view, setView] = useState<"design" | "export">("design");
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState<{ text: string; from: Element | null } | null>(null);
  const colors = useMemo(() => resolve(design), [design]);
  // Variants keep the order they have in the file.
  const variants = useMemo(() => Object.fromEntries(list.map(({ id }) => [id, [...sources[`examples/${id}.tsx`].matchAll(/^export (?:const|function) (\w+)/gm)].map(match => match[1])])), [sources]);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), 1800);
    return () => clearTimeout(timer);
  }, [note]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || typedIn(e.target as HTMLElement)) return;
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  const copy = (text: string, done: string) => {
    const from = document.activeElement;
    writeClipboard(text).then(() => { setFailed(null); setNote(done); }, () => { setFailed({ text, from }); setNote(""); });
  };
  /** Back to the button that was pressed, or to the current screen's when it is gone. */
  const closeFailed = () => {
    const back = failed?.from?.isConnected ? failed.from : document.querySelector("header [aria-pressed=true]");
    (back as HTMLElement | null)?.focus();
    setFailed(null);
  };
  const modes: Mode[] = mode === "both" ? ["light", "dark"] : [mode];

  return <div className={`${styles.page} ${styles.screen} ${fontClassName}`} style={{ "--p": colors.light["color.primary"] } as React.CSSProperties}>
    <LiveStyles design={design} />
    {view === "design" && <button type="button" className={styles.skip} onClick={() => firstField()?.focus()}>Skip to properties</button>}
    <header className={styles.header}>
      <h1 className={styles.hidden}>Token studio</h1>
      <Link href="/" className={styles.home} aria-label="bambiui home"><Mark className={styles.logo} /><span>bambiui</span></Link>
      <SystemSwitcher />
      <Segmented label="Screens" options={views} value={view} onChange={setView} />
      <AgentButton say={setNote} />
    </header>
    <Unsaved say={setNote} />
    <main>
      {view === "export" ? <ExportView sources={sources} copy={copy} /> : <section className={styles.design}>
        <Navigation sel={sel} />
        <div className={styles.mid}>
          <div className={styles.top}>
            <h2>{byId.get(sel)?.name ?? "All components"}</h2>
            <About sel={sel} count={variants[sel]?.length ?? 0} />
            <select className={styles.jump} aria-label="Foundation or component" value={sel} onChange={e => show({ sel: e.target.value })}>
              {sections.map(([group, rows]) => <optgroup key={group} label={group}>{rows.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</optgroup>)}
            </select>
            <div className={styles.tools}>
              {!isStarter(id) && <button type="button" onClick={() => { resetDesign(); setNote("Reset. Undo brings it back."); }}>Reset all</button>}
              <div role="group" aria-label="History">
                <button type="button" aria-label="Undo" title="Undo" disabled={!past.length} onClick={undo}><UndoIcon /></button>
                <button type="button" aria-label="Redo" title="Redo" disabled={!future.length} onClick={redo}><RedoIcon /></button>
              </div>
              <Segmented label="Preview mode" options={previewModes} icons={modeIcons} value={mode} onChange={next => show({ mode: next })} />
            </div>
          </div>
          {sel === "color" && <Palette colors={colors} mode={modes[0]} copy={copy} />}
          <Stages sel={sel} modes={modes} variants={variants} />
        </div>
        <PropertyPanel colors={colors} />
      </section>}
    </main>
    {failed && <div className={styles.agent} role="region" aria-label="Text to copy" onKeyDown={e => { if (e.key === "Escape") closeFailed(); }}>
      <CopyByHand text={failed.text} attempt={failed} />
      <button type="button" className={styles.btn} onClick={closeFailed}>Close</button>
    </div>}
    <AgentBar />
    <div className={styles.note} role="status">{ready && (note || news || copiedNote(copied))}</div>
  </div>;
}
