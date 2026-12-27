"use client";
import { Component, createRef, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DraftText } from "./controls";
import { ChevronIcon, DeleteIcon, DuplicateIcon, PlusIcon } from "./icons";
import { addSystem, deleteSystem, duplicateSystem, isStarter, openSystem, renameSystem, useStudio } from "./store";
import styles from "./studio.module.css";

/** Below the header for as long as work is not saved, also with the menu closed. The box is always there, so its text is announced when it comes, and only then. */
export function Unsaved() {
  const { systems, unsaved } = useStudio(), names = systems.filter(({ id }) => unsaved.includes(id)).map(({ name }) => `“${name}”`), one = names.length === 1;
  return <Warning ids={unsaved}>{names.length > 0 && `${names.length > 2 ? `${names.length} systems` : names.join(" and ")} ${one ? "is" : "are"} not saved: this browser's storage is full or blocked. Export ${one ? "it" : "them"} before you close this tab.`}</Warning>;
}

/**
 * On small screens the page scrolls, and the warning may come above what is on screen. That stays where it is then, and a short line says it for a while,
 * clear of the field in use. Screen readers have heard the warning itself, so the line is not for them.
 */
class Warning extends Component<{ ids: string[]; children: React.ReactNode }, { top: number | null; low?: boolean }> {
  state = { top: null, low: false };
  box = createRef<HTMLDivElement>();
  timer?: ReturnType<typeof setTimeout>;
  getSnapshotBeforeUpdate() { return this.box.current!.getBoundingClientRect(); }
  componentDidUpdate({ ids }: { ids: string[] }, _: unknown, before: DOMRect) {
    if (before.top >= 0) return;
    // How far the rest really moved: at its end, a page that gets shorter has already scrolled itself.
    const moved = this.box.current!.getBoundingClientRect().bottom - before.bottom;
    if (moved) scrollBy(0, moved);
    if (this.props.ids.every(id => ids.includes(id))) return;
    const field = document.activeElement?.matches("input, select, textarea") && document.activeElement.getBoundingClientRect();
    const low = field && field.top < 90 && field.bottom > 0;
    this.setState({ top: low ? field.bottom + 8 : 10, low });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.setState({ top: null }), 5000);
  }
  componentWillUnmount() { clearTimeout(this.timer); }
  render() {
    return <>
      <div className={styles.unsaved} role="status" ref={this.box}>{this.props.children}</div>
      {this.state.top !== null && this.props.ids.length > 0 && <p className={styles.brief} style={{ top: this.state.top }} data-low={this.state.low || undefined} aria-hidden>Not saved: storage is full or blocked.</p>}
    </>;
  }
}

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

  // Only the list and the menu scroll to the open system, not the page: that would take the button away, which has the focus.
  useEffect(() => {
    const item = open && root.current?.querySelector("li [aria-current]");
    if (item) for (const box of [item.closest("ul")!, item.closest("[role=group]")!]) {
      const { top, bottom } = item.getBoundingClientRect(), view = box.getBoundingClientRect();
      box.scrollTop += Math.min(0, top - view.top - 40) || Math.max(0, bottom - view.bottom + 40);
    }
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
      {unsaved.length > 0 && <p>Not saved: {systems.filter(system => unsaved.includes(system.id)).map(system => system.name).join(", ")}. This browser&apos;s storage is full or blocked.</p>}
    </div>}
  </div>;
}
