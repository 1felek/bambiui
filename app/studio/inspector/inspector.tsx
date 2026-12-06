"use client";

import { useMemo, useState } from "react";
import { Button } from "../controls";
import { tokenToCss, type FoundationMode, type FoundationResolver } from "../foundation/resolve";
import { compatibleStyleTokens, styleFields } from "../style/fields";
import type { NativeMetadata } from "../style/metadata";
import { styleModes, targetKey, type StyleOverride, type StyleOverrideDocument, type StyleTarget } from "../style/overrides";
import { createStyleEngine } from "../style/resolve";
import shared from "../studio.module.css";
import { anatomyRows, authoredOverride, draftFor, indexOverrides, modeLabel, sourceLabel, stateLabel } from "./model";
import styles from "./inspector.module.css";

const modes = ["all", ...styleModes] as const;

function FieldEditor({ target, entry, foundation, previewMode, onSave, onReset }: {
  target: StyleTarget;
  entry?: StyleOverride;
  foundation: FoundationResolver;
  previewMode: FoundationMode;
  onSave: (entry: StyleOverride) => void;
  onReset: (target: StyleTarget) => void;
}) {
  const [pending, setPending] = useState<ReturnType<typeof draftFor> | null>(null);
  const [error, setError] = useState("");
  const draft = pending ?? draftFor(entry);
  const spec = styleFields[target.field];
  const tokens = compatibleStyleTokens(target.field);
  const reference = tokens.find(token => token === draft.token);
  const valueMode = target.mode === "all" ? previewMode : target.mode;
  function change(next: Partial<typeof draft>) { setPending({ ...draft, ...next }); setError(""); }
  return <form className={styles.editor} onSubmit={event => {
    event.preventDefault();
    try { onSave(authoredOverride(target, draft)); setPending(null); setError(""); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Could not apply this style."); }
  }} onKeyDown={event => { if (event.key === "Escape") { setPending(null); setError(""); } }}>
    <label className={shared.field}>Value type<select value={draft.kind} onChange={event => change({ kind: event.target.value === "token" ? "token" : "literal" })}>
      <option value="literal">Literal</option>{tokens.length > 0 && <option value="token">Foundation token</option>}
    </select></label>
    {draft.kind === "token" ? <>
      <label className={shared.field}>Foundation token<select value={draft.token} onChange={event => change({ token: event.target.value })}>
        <option value="">Choose a token</option>{tokens.map(token => <option key={token}>{token}</option>)}
      </select></label>
      {reference && <p>Token in {modeLabel[valueMode]}: <code>{tokenToCss(foundation.get(reference, valueMode))}</code></p>}
    </> : <>
      <label className={shared.field}>Literal value
        {"options" in spec ? <select value={draft.literal} onChange={event => change({ literal: event.target.value })}>
          <option value="">Choose a value</option>{spec.options.map(option => <option key={option}>{option}</option>)}
        </select> : <input value={draft.literal} onChange={event => change({ literal: event.target.value })} spellCheck={false}
          inputMode={spec.kind === "number" || spec.kind === "length" ? "decimal" : undefined} aria-invalid={Boolean(error) || undefined} />}
      </label>
      {spec.kind === "length" && (spec.percent ? <label className={shared.field}>Unit<select value={draft.unit} onChange={event => change({ unit: event.target.value })}>
        <option value="px">px</option><option value="%">%</option>
      </select></label> : <p>Unit: px</p>)}
      {spec.kind === "color" && <small>Use #rrggbb{target.field === "outline-color" ? "." : " or transparent."}</small>}
    </>}
    {error && <p role="alert">{error}</p>}
    <div className={styles.actions}>
      <Button type="submit" disabled={!pending}>Apply override</Button>
      <Button type="button" disabled={!entry} onClick={() => {
        try { onReset(target); setPending(null); setError(""); }
        catch (problem) { setError(problem instanceof Error ? problem.message : "Could not reset this style."); }
      }}>Reset exact override</Button>
    </div>
  </form>;
}

export function ComponentInspector({ metadata, library, component, foundation, overrides, previewMode, ready, revision, onSave, onReset }: {
  metadata: NativeMetadata;
  library: string;
  component: string;
  foundation: FoundationResolver;
  overrides: StyleOverrideDocument;
  previewMode: FoundationMode;
  ready: boolean;
  revision: number;
  onSave: (entry: StyleOverride) => void;
  onReset: (target: StyleTarget) => void;
}) {
  const engine = useMemo(() => createStyleEngine(metadata, overrides, foundation), [metadata, overrides, foundation]);
  const descriptor = engine.component(library, component);
  const rows = useMemo(() => anatomyRows(descriptor), [descriptor]);
  const [partId, setPart] = useState("");
  const [stateId, setState] = useState("base");
  const [fieldId, setField] = useState("");
  const [mode, setMode] = useState<StyleTarget["mode"]>("all");
  const row = rows.find(item => item.part.id === partId) ?? rows.find(item => item.states.some(state => state.fields.length)) ?? rows[0];
  const state = row.states.find(item => item.id === stateId) ?? row.states[0];
  const field = state.fields.find(item => item === fieldId) ?? state.fields[0];
  const rules = useMemo(() => ({
    light: engine.resolveComponent(library, component, "light"),
    dark: engine.resolveComponent(library, component, "dark"),
  }), [engine, library, component]);
  const index = useMemo(() => indexOverrides(overrides.overrides), [overrides]);
  const target = field ? { library, component, part: row.part.id, state: state.id, field, mode } : null;
  const exact = target ? index.get(targetKey(target)) : undefined;

  return <section id="workspace-inspector" tabIndex={-1} className={`${shared.fields} ${styles.panel}`} aria-label="Component style inspector">
    <h2>{descriptor.name} anatomy &amp; styles</h2>
    <p>Choose a part and state to edit. State selection changes the editing target, not the native specimen. Trigger states in the live preview. <a href="#workspace-preview">Go to live preview</a>.</p>
    <div className={styles.matrix} tabIndex={0} role="region" aria-label="Scrollable native anatomy">
      <table>
        <caption>Native anatomy · {modeLabel[previewMode]} preview</caption>
        <thead><tr><th scope="col">Part (logical parent)</th><th scope="col">Role</th><th scope="col">States and editable fields</th></tr></thead>
        <tbody>{rows.map(item => <tr key={item.part.id} data-part={item.part.id}>
          <th scope="row"><span>{item.name}</span>{item.part.parent && <small>Inside {rows.find(parent => parent.part.id === item.part.parent)?.name}</small>}</th>
          <td>{item.part.render === "portal" ? "Portal" : item.part.render === "context" ? "Context" : item.states.some(state => state.fields.length) ? "Editable element" : "Structural element"}</td>
          <td>{item.states.map(choice => <div key={choice.id} className={styles.state}>
            <Button type="button" aria-pressed={row === item && state === choice} aria-label={`${item.name}: ${stateLabel(choice.id)}`} onClick={() => {
              setPart(item.part.id); setState(choice.id); setField("");
            }}>{stateLabel(choice.id)}</Button>
            <small>{choice.fields.length ? choice.fields.join(", ") : "No editable fields"}</small>
          </div>)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <fieldset className={styles.editor} disabled={!ready}>
      <legend>{row.name} · {stateLabel(state.id)}</legend>
      {state.when.length > 0 && <p>Native condition: {state.when.map(condition => condition.kind === "pseudo" ? `:${condition.name}` : `[${condition.name}${condition.equals === undefined ? "" : `=${JSON.stringify(condition.equals)}`}]`).join(" and ")}</p>}
      {!field || !target ? <p>No appearance controls are available for this part and state.</p> : <>
        <div className={styles.selectors}>
          <label className={shared.field}>Style property<select value={field} onChange={event => setField(event.target.value)}>
            {state.fields.map(option => <option key={option}>{option}</option>)}
          </select></label>
          <label className={shared.field}>Override scope<select value={mode} onChange={event => {
            const value = modes.find(option => option === event.target.value);
            if (value) setMode(value);
          }}>{modes.map(option => <option key={option} value={option}>{modeLabel[option]}</option>)}</select></label>
        </div>
        <dl className={styles.readout} aria-label="Effective style declarations" aria-live="polite">
          {styleModes.map(theme => {
            const style = rules[theme].find(rule => rule.part === target.part && rule.state === target.state)?.declarations.find(entry => entry.field === field);
            return <div key={theme} data-effective={theme}><dt>{modeLabel[theme]}{theme === previewMode ? " (preview)" : ""}</dt>
              <dd>{style ? <><code>{style.cssValue}</code> · {sourceLabel[style.source]}</> : "No declaration for this state"}</dd></div>;
          })}
        </dl>
        <p>These are resolved declarations for the selection, not computed styles. Other matching states and native CSS can still affect the result.</p>
        <ul className={styles.explicit} aria-label="Explicit overrides for this property">{modes.map(scope => {
          const value = index.get(targetKey({ ...target, mode: scope }))?.value;
          return <li key={scope}>{modeLabel[scope]}: {value ? <code>{value.kind === "token" ? value.ref : `${value.value}${"unit" in value ? value.unit : ""}`}</code> : "No override"}</li>;
        })}</ul>
        <FieldEditor key={`${targetKey(target)}/${revision}`} entry={exact} {...{ target, foundation, previewMode, onSave, onReset }} />
      </>}
    </fieldset>
  </section>;
}
