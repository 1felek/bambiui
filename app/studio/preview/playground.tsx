"use client";

import { useState, type ReactNode } from "react";
import { Button } from "../controls";
import { readNativeControlValue } from "../style/metadata";
import shared from "../studio.module.css";
import { controlKey, playgroundControls, resolveNativePreview, type PlaygroundControl } from "./binding";
import styles from "./playground.module.css";

type Values = ReadonlyMap<string, boolean | string>;

function StringControl({ control, value, commit }: { control: PlaygroundControl; value: string; commit: (value: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  return <form className={styles.text} onSubmit={event => {
    event.preventDefault();
    if (draft === null) return;
    try { commit(draft); setDraft(null); setInvalid(false); }
    catch { setInvalid(true); }
  }}>
    <label className={shared.field}>{control.control.label}
      <input value={draft ?? value} maxLength={64} spellCheck={false} aria-invalid={invalid || undefined}
        onChange={event => { setDraft(event.target.value); setInvalid(false); }}
        onKeyDown={event => { if (event.key === "Escape") { setDraft(null); setInvalid(false); } }} />
    </label>
    <Button type="submit" disabled={draft === null}>Apply value</Button>
    {invalid && <small role="alert">Use 1–64 letters, digits, underscores or hyphens.</small>}
  </form>;
}

export function NativePlayground({ selection, children }: {
  selection: Parameters<typeof resolveNativePreview>;
  children: (playground: { values: Values; revision: number }) => ReactNode;
}) {
  const [values, setValues] = useState<Values>(() => new Map());
  const [revision, setRevision] = useState(0);
  const preview = resolveNativePreview(...selection);
  const controls = preview.status === "ready" ? playgroundControls(preview.component, preview.binding) : [];
  return <>
    {children({ values, revision })}
    {controls.length > 0 && <fieldset className={styles.panel}>
      <legend>Native playground</legend>
      <p>Temporary props for this live specimen. They are not saved or exported.</p>
      {controls.map(control => {
        const key = controlKey(control);
        const value = values.get(key) ?? control.control.default;
        const commit = (input: boolean | string) => {
          const next = readNativeControlValue(control, input, key);
          setValues(current => new Map(current).set(key, next));
        };
        if (control.kind === "boolean") return <label className={styles.checkbox} key={key}>
          <input type="checkbox" checked={value === true} onChange={event => commit(event.target.checked)} />
          {control.control.label}
        </label>;
        if (control.kind === "enum") return <label className={shared.field} key={key}>{control.control.label}
          <select value={String(value)} onChange={event => commit(event.target.value)}>{control.choices.map(choice => <option key={choice}>{choice}</option>)}</select>
        </label>;
        return <StringControl key={`${key}/${revision}`} control={control} value={String(value)} commit={commit} />;
      })}
      <Button type="button" onClick={() => { setValues(new Map()); setRevision(current => current + 1); }}>Reset playground</Button>
    </fieldset>}
  </>;
}
