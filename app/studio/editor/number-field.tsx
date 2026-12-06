"use client";

import { useId, useRef, useState } from "react";
import { Button } from "../controls";
import { parseNumericDraft } from "./numeric-values";
import styles from "../studio.module.css";

export function NumberField({ label, value, bounds, unit = "px", integer = false, onCommit, onReset }: {
  label: string;
  value: number;
  bounds: { min: number; max: number };
  unit?: string;
  integer?: boolean;
  onCommit: (value: number) => void;
  onReset?: () => void;
}) {
  const id = useId();
  const reset = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  function commit(text: string) {
    const next = parseNumericDraft(text, bounds);
    const valid = next !== null && (!integer || Number.isInteger(next));
    setInvalid(!valid);
    if (valid) {
      onCommit(next);
      setDraft(null);
    }
  }
  return <><div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <input id={id} type="text" inputMode={integer ? "numeric" : "decimal"} value={draft ?? value} aria-invalid={invalid || undefined} aria-describedby={`${id}-hint`}
      onChange={(event) => { setDraft(event.target.value); setInvalid(false); }}
      onBlur={(event) => { if (draft !== null && (!reset.current || event.relatedTarget !== reset.current)) commit(event.currentTarget.value); }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && draft !== null) commit(event.currentTarget.value);
        if (event.key === "Escape") { setDraft(null); setInvalid(false); }
      }} />
    <small id={`${id}-hint`} aria-live="polite">{invalid ? `Enter ${integer ? "a whole number" : "a number"} from ` : "Range: "}{bounds.min}–{bounds.max}{unit && ` ${unit}`}.</small>
  </div>
    {onReset && <Button ref={reset} type="button" onClick={() => { setDraft(null); setInvalid(false); onReset(); }}>Reset {label.toLowerCase()}</Button>}
  </>;
}
