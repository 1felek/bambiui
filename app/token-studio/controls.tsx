"use client";
import { Component, Fragment, useEffect, useId, useState } from "react";
import styles from "./studio.module.css";

/** `#abc`, `abc` and `#aabbcc` all become `#aabbcc`; anything else is null. */
export function parseHex(input: string) {
  const digits = input.trim().toLowerCase().replace(/^#/, "");
  const full = /^[0-9a-f]{3}$/.test(digits) ? [...digits].map(c => c + c).join("") : digits;
  return /^[0-9a-f]{6}$/.test(full) ? `#${full}` : null;
}

export function ColorPicker({ label, value, onChange, id }: { label?: string; value: string; onChange: (value: string) => void; id?: string }) {
  return <input type="color" id={id} aria-label={label} value={value} onChange={e => onChange(e.target.value)} />;
}

/** Focus goes on when the control that has it is removed. `next` looks at that control before the change, and what it returns finds the place after it. */
export class KeepFocus extends Component<{ next: (control: Element) => (() => HTMLElement | null | undefined) | null; children: React.ReactNode }> {
  getSnapshotBeforeUpdate() {
    const control = document.activeElement;
    return { control, find: control && this.props.next(control) };
  }
  componentDidUpdate(_: unknown, __: unknown, { control, find }: ReturnType<KeepFocus["getSnapshotBeforeUpdate"]>) { if (find && !control?.isConnected) find()?.focus(); }
  render() { return this.props.children; }
}

/** False for a moment after the page comes: a live region has to be there, and empty, before its text is, or screen readers may not hear of it. */
export function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setReady(true), 100); return () => clearTimeout(timer); }, []);
  return ready;
}

/** Now, or once the mouse button that is down is released: a control that moves in between would miss its click. */
function afterPress(run: () => void) {
  if (!document.querySelector(":active")) return run();
  const heard = new AbortController();
  for (const type of ["pointerup", "pointercancel", "click"]) addEventListener(type, () => { heard.abort(); setTimeout(run); }, { capture: true, signal: heard.signal });
}

type DraftProps = Omit<React.ComponentProps<"input">, "value"> & { value: string | number; valid: (input: string) => boolean; rule: (input: string) => string; onDraft?: (input: string) => void; onDone?: (input: string) => void };

/** Marks an invalid entry while it is typed. On Enter or when focus leaves, the last value comes back and `rule` says why, until the next entry or value. */
function Draft({ value, valid, rule, onDraft, onDone, ...input }: DraftProps) {
  const [draft, setDraft] = useState<string | null>(null), [refused, setRefused] = useState<{ value: string | number; why: string } | null>(null), rules = useId();
  if (refused && refused.value !== value) setRefused(null);
  const finish = () => {
    if (draft === null) return;
    setDraft(null);
    if (valid(draft)) onDone?.(draft); else afterPress(() => setRefused({ value, why: rule(draft) }));
  };
  return <>
    <input {...input} data-draft value={draft ?? value} aria-invalid={draft !== null && !valid(draft) || undefined} aria-describedby={refused ? rules : undefined}
      onChange={e => { setRefused(null); setDraft(e.target.value); if (valid(e.target.value)) onDraft?.(e.target.value); }} onBlur={finish}
      onKeyDown={e => { if (e.key === "Enter") finish(); if (e.key === "Escape") { setDraft(null); setRefused(null); } }} />
    {refused && <span id={rules} role="alert" className={styles.refused}>{refused.why} It is still {value}.</span>}
  </>;
}

/** Text that is only taken when it is valid: on Enter or when focus leaves. `rule` says what is, unless it was empty; most of these are colors. */
export function DraftText({ id, label, value, parse, rule = `${label} must be a color such as #1a2b3c.`, onCommit, className, maxLength }: {
  id?: string; label?: string; value: string; parse: (input: string) => string | null; rule?: string; onCommit: (value: string) => void; className?: string; maxLength?: number;
}) {
  return <Draft type="text" id={id} aria-label={label} className={className} maxLength={maxLength} spellCheck={false} autoComplete="off" value={value} rule={text => text.trim() ? rule : "This can't be empty."}
    valid={text => parse(text) !== null} onDone={text => { const next = parse(text)!; if (next !== value) onCommit(next); }} />;
}

type NumberProps = { label: string; value: number; min: number; max: number; step?: number; whole?: boolean; onChange: (value: number) => void };

/** Every valid number applies while typing; an unfinished or out-of-range one waits. */
export function NumberInput({ id, label, value, min, max, step = 1, whole, onChange }: NumberProps & { id?: string }) {
  return <Draft type="number" id={id} aria-label={label} value={value} min={min} max={max} step={step} rule={() => `${label} must be a ${whole ? "whole " : ""}number from ${min} to ${max}.`}
    valid={text => text !== "" && Number(text) >= min && Number(text) <= max && (!whole || Number.isInteger(Number(text)))} onDraft={text => onChange(Number(text))} />;
}

export function Slider({ label, value, min, max, step = 1, onChange }: NumberProps) {
  return <input type="range" className={styles.range} aria-label={`${label} slider`} value={value} min={min} max={max} step={step} onChange={e => onChange(Number(e.target.value))} />;
}

/** A token's name, which may go on in the next line before a capital, but not inside a word. Browsers read a space there, so the field of such a label has the plain name as its `aria-label`. */
export const TokenName = ({ children }: { children: string }) => children.split(/(?=[A-Z])/).map((word, i) => <Fragment key={i}>{i > 0 && <wbr />}{word}</Fragment>);

export function NumberRow({ id, back, ...props }: NumberProps & { id: string; back?: React.ReactNode }) {
  return <div className={styles.row}>
    <label htmlFor={id}><TokenName>{props.label}</TokenName></label>
    <span className={styles.ctl}>{back}<NumberInput id={id} {...props} /></span>
    <Slider {...props} />
  </div>;
}

export function BackButton({ name, title, onClick }: { name: string; title: string; onClick: () => void }) {
  return <button type="button" className={styles.x} aria-label={`${name}: ${title}`} title={title} onClick={onClick}>×</button>;
}

/** With `icons`, each option shows its icon and its text becomes the name and the tooltip. */
export function Segmented<T extends string>({ label, options, icons, value, onChange }: { label: string; options: readonly (readonly [T, string, ...unknown[]])[]; icons?: Record<T, React.ReactNode>; value: T; onChange: (value: T) => void }) {
  return <div className={styles.seg} role="group" aria-label={label}>
    {options.map(([key, text]) => <button type="button" key={key} aria-pressed={key === value} aria-label={icons && text} title={icons && text} onClick={() => onChange(key)}>{icons?.[key] ?? text}</button>)}
  </div>;
}
