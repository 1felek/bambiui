"use client";
import { useState } from "react";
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

/** Text that is only taken when it is valid: on Enter or when focus leaves. An invalid entry goes back to the last value. */
export function DraftText({ id, label, value, parse, onCommit, className, maxLength }: {
  id?: string; label?: string; value: string; parse: (input: string) => string | null; onCommit: (value: string) => void; className?: string; maxLength?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const finish = () => {
    if (draft === null) return;
    const next = parse(draft);
    setDraft(null);
    if (next !== null && next !== value) onCommit(next);
  };
  return <input type="text" id={id} aria-label={label} aria-invalid={draft !== null && parse(draft) === null || undefined} className={className} maxLength={maxLength}
    spellCheck={false} autoComplete="off" value={draft ?? value} onChange={e => setDraft(e.target.value)} onBlur={finish}
    onKeyDown={e => { if (e.key === "Enter") finish(); if (e.key === "Escape") setDraft(null); }} />;
}

type NumberProps = { label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void };

/** Every valid number applies while typing; an unfinished or out-of-range one waits and is dropped on blur. */
export function NumberInput({ id, label, value, min, max, step = 1, onChange }: NumberProps & { id?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return <input type="number" id={id} aria-label={id ? undefined : label} value={draft ?? value} min={min} max={max} step={step}
    onChange={e => {
      setDraft(e.target.value);
      const next = Number(e.target.value);
      if (e.target.value !== "" && next >= min && next <= max) onChange(next);
    }} onBlur={() => setDraft(null)} />;
}

export function Slider({ label, value, min, max, step = 1, onChange }: NumberProps) {
  return <input type="range" className={styles.range} aria-label={`${label} slider`} value={value} min={min} max={max} step={step} onChange={e => onChange(Number(e.target.value))} />;
}

export function NumberRow({ id, back, ...props }: NumberProps & { id: string; back?: React.ReactNode }) {
  return <div className={styles.row}>
    <label htmlFor={id}>{props.label}</label>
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
