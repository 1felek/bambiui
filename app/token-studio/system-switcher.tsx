"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DraftText } from "./controls";
import { ChevronIcon, DeleteIcon, DuplicateIcon, PlusIcon } from "./icons";
import { addSystem, deleteSystem, openSystem, renameSystem, useStudio } from "./store";
import styles from "./studio.module.css";

export function SystemSwitcher() {
  const { id, systems, design, unreadable, unsaved } = useStudio();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const { name } = systems.find(system => system.id === id)!;

  useEffect(() => {
    if (!open) return;
    const onPress = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("pointerdown", onPress);
    return () => removeEventListener("pointerdown", onPress);
  }, [open]);

  // The panel goes first, so an unfinished name is dropped with it instead of being saved when focus moves.
  const close = () => { flushSync(() => setOpen(false)); trigger.current?.focus(); };
  const add = (wanted?: string, from?: typeof design) => {
    flushSync(() => { addSystem(wanted, from); });
    const input = root.current?.querySelector("input");
    input?.focus();
    input?.select();
  };

  return <div className={styles.systems} ref={root}
    onKeyDown={e => {
      if (!open || e.key !== "Escape" && !(e.key === "Enter" && e.target instanceof HTMLInputElement)) return;
      e.preventDefault(); // or Enter would press the button that gets focus
      close();
    }}
    onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
    <button type="button" className={styles.current} ref={trigger} aria-label={`Design system: ${name}`} title={name} aria-expanded={open} onClick={() => setOpen(!open)}><span>{name}</span><ChevronIcon /></button>
    {open && <div className={styles.panel} role="group" aria-label="Design systems">
      <ul>{systems.map(system => <li key={system.id}>
        <button type="button" title={system.name} aria-current={system.id === id || undefined} onClick={() => { openSystem(system.id); close(); }}>{system.name}</button></li>)}</ul>
      <label htmlFor="system-name">Name</label>
      <DraftText key={id} id="system-name" value={name} maxLength={60} parse={text => text.trim() || null} onCommit={renameSystem} />
      <div>
        <button type="button" className={styles.btn} onClick={() => add()}><PlusIcon />New</button>
        <button type="button" className={styles.btn} onClick={() => add(`${name} copy`, design)}><DuplicateIcon />Duplicate</button>
        <button type="button" className={styles.btn} aria-label="Delete" title={systems.length > 1 ? "Delete" : "The last system can't be deleted"} disabled={systems.length < 2}
          onClick={() => { if (confirm(`Delete “${name}”? This can't be undone.`)) { deleteSystem(); close(); } }}><DeleteIcon /></button>
      </div>
      {unreadable > 0 && <p>{unreadable === 1 ? "1 saved system" : `${unreadable} saved systems`} can&apos;t be read. Nothing was deleted.</p>}
      {unsaved && <p role="alert">Not saved. This browser&apos;s storage is full or blocked.</p>}
    </div>}
  </div>;
}
