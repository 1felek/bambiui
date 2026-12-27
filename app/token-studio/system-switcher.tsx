"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DraftText } from "./controls";
import { ChevronIcon, DeleteIcon, DuplicateIcon, PlusIcon } from "./icons";
import { addSystem, deleteSystem, duplicateSystem, isStarter, openSystem, renameSystem, useStudio } from "./store";
import styles from "./studio.module.css";

export function SystemSwitcher() {
  const { id, systems, unreadable, unsaved } = useStudio();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const { name } = systems.find(system => system.id === id)!, starter = isStarter(id);
  const groups = [["Starters", systems.filter(system => isStarter(system.id))], ["Your systems", systems.filter(system => !isStarter(system.id))]] as const;

  useEffect(() => {
    if (!open) return;
    const onPress = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("pointerdown", onPress);
    return () => removeEventListener("pointerdown", onPress);
  }, [open]);

  // The panel goes first, so an unfinished name is dropped with it instead of being saved when focus moves.
  const close = () => { flushSync(() => setOpen(false)); trigger.current?.focus(); };
  const add = (make: () => string) => {
    flushSync(() => { make(); });
    const input = root.current?.querySelector("input");
    input?.focus();
    input?.select();
  };

  return <div className={styles.systems} ref={root}
    onKeyDown={e => {
      if (!open || e.key !== "Escape" && !(e.key === "Enter" && e.target instanceof HTMLInputElement && e.target.value.trim())) return;
      e.preventDefault(); // or Enter would press the button that gets focus
      close();
    }}
    onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
    <button type="button" className={styles.current} ref={trigger} aria-label={`Design system: ${name}`} title={name} aria-expanded={open} onClick={() => setOpen(!open)}><span>{name}</span><ChevronIcon /></button>
    {open && <div className={styles.panel} role="group" aria-label="Design systems">
      {groups.map(([title, rows]) => rows.length > 0 && <section key={title}><h2>{title}</h2><ul aria-label={title}>{rows.map(system => <li key={system.id}>
        <button type="button" title={system.name} aria-current={system.id === id || undefined} onClick={() => { openSystem(system.id); close(); }}>{system.name}</button></li>)}</ul></section>)}
      {starter ? <p>{name} is a starter and stays as it is. Your first change makes a copy.</p> : <>
        <label htmlFor="system-name">Name</label>
        <DraftText key={id} id="system-name" value={name} maxLength={60} parse={text => text.trim() || null} onCommit={renameSystem} />
      </>}
      <div>
        <button type="button" className={styles.btn} onClick={() => add(addSystem)}><PlusIcon />New</button>
        <button type="button" className={styles.btn} onClick={() => add(duplicateSystem)}><DuplicateIcon />Duplicate</button>
        {!starter && <button type="button" className={styles.btn} aria-label="Delete" title="Delete"
          onClick={() => { if (confirm(`Delete “${name}”? This can't be undone.`)) { deleteSystem(); close(); } }}><DeleteIcon /></button>}
      </div>
      {unreadable > 0 && <p>{unreadable === 1 ? "1 saved system" : `${unreadable} saved systems`} can&apos;t be read. Nothing was deleted.</p>}
      {unsaved && <p role="alert">Not saved. This browser&apos;s storage is full or blocked.</p>}
    </div>}
  </div>;
}
