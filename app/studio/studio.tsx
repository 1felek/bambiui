"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import type { ColorTokenKey, PaletteMode } from "./foundation/color-engine";
import { StudioRecoveryLink } from "./compatibility/studio-recovery-link";
import { Button } from "./controls";
import { parseNumericDraft } from "./editor/numeric-values";
import { checkContrastPair } from "./foundation/color-math";
import { editFoundation } from "./foundation/operations";
import { resolveFoundation, tokenToCss } from "./foundation/resolve";
import { createFoundation } from "./foundation/schema";
import { baseFontSizeField, radiusField, spacingField, typographyNumericFields } from "./foundation/units";
import { foundationIds, foundationLabels, type FoundationId } from "./foundations";
import styles from "./studio.module.css";

const colorSamples = ["background", "foreground", "muted", "primary", "onPrimary", "secondary", "success", "warning", "danger", "info"] as const;

function NumberField({ label, value, bounds, unit = "px", onCommit }: {
  label: string;
  value: number;
  bounds: { min: number; max: number };
  unit?: string;
  onCommit: (value: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  function commit(text: string) {
    const next = parseNumericDraft(text, bounds);
    setInvalid(next === null);
    if (next !== null) {
      onCommit(next);
      setDraft(null);
    }
  }
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <input id={id} type="text" inputMode="decimal" value={draft ?? value} aria-invalid={invalid || undefined} aria-describedby={`${id}-hint`}
      onChange={(event) => { setDraft(event.target.value); setInvalid(false); }}
      onBlur={(event) => { if (draft !== null) commit(event.currentTarget.value); }}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit(event.currentTarget.value);
        if (event.key === "Escape") { setDraft(null); setInvalid(false); }
      }} />
    <small id={`${id}-hint`} aria-live="polite">{invalid ? "Enter a number from " : "Range: "}{bounds.min}–{bounds.max}{unit && ` ${unit}`}.</small>
  </div>;
}

function Colors() {
  const [foundation, setFoundation] = useState(createFoundation);
  const [mode, setMode] = useState<PaletteMode>("light");
  const resolved = useMemo(() => resolveFoundation(foundation), [foundation]);
  const color = (key: ColorTokenKey) => resolved.get(`color.${key}`, mode).value;
  const pairs = [
    ["Text on background", color("foreground"), color("background")],
    ["Text on primary", color("onPrimary"), color("primary")],
  ] as const;
  return <div className={styles.columns}>
    <div className={styles.fields}>
      <label className={styles.field}>Palette source<input type="color" value={foundation.color.source} onChange={e => {
              const value = e.target.value;
              setFoundation(current => editFoundation(current, { kind: "set-color-source", value }));
            }} /></label>
      <label className={styles.field}>Color mode<select value={mode} onChange={e => setMode(e.target.value === "dark" ? "dark" : "light")}><option value="light">Light</option><option value="dark">Dark</option></select></label>
    </div>
    <section className={styles.specimen} aria-label="Generated colors" style={{ background: color("background"), color: color("foreground") }}>
      <h2>Palette</h2>
      <ul className={styles.swatches}>{colorSamples.map(role => <li key={role}>
        <span aria-hidden="true" className={styles.swatch} style={{ background: color(role), borderColor: color("border") }} />
        <span>{role} <code>{color(role)}</code></span>
      </li>)}</ul>
      <h2>Contrast pairs</h2>
      <ul>{pairs.map(([label, foreground, background]) => {
        const { ratio, passes } = checkContrastPair(foreground, background);
        return <li key={label}>{label}: {ratio.toFixed(2)}:1 ({passes ? "meets" : "below"} 4.5:1)</li>;
      })}</ul>
      <p>These results apply only to the listed opaque color pairs.</p>
    </section>
  </div>;
}

function Typography() {
  const [foundation, setFoundation] = useState(createFoundation);
  const resolved = useMemo(() => resolveFoundation(foundation), [foundation]);
  const fontSize = resolved.get("typography.fontSize", "light");
  const lineHeight = resolved.get("typography.lineHeight", "light");
  return <div className={styles.columns}>
    <div className={styles.fields}>
      <NumberField label="Base font size" value={fontSize.value} bounds={baseFontSizeField}
        onCommit={value => setFoundation(current => editFoundation(current, { kind: "set-value", domain: "typography", token: "fontSize", value }))} />
      <NumberField label="Line height" value={lineHeight.value} bounds={typographyNumericFields.lineHeight} unit=""
        onCommit={value => setFoundation(current => editFoundation(current, { kind: "set-value", domain: "typography", token: "lineHeight", value }))} />
    </div>
    <section className={styles.specimen} aria-label="Typography specimen">
      <h2>Text sample</h2>
      <p style={{ fontSize: tokenToCss(fontSize), lineHeight: tokenToCss(lineHeight) }}>Good typography gives every line room to breathe. Adjust the base size and line height to see how they affect this sample.</p>
    </section>
  </div>;
}

function Spacing() {
  const [foundation, setFoundation] = useState(createFoundation);
  const resolved = useMemo(() => resolveFoundation(foundation), [foundation]);
  const radius = resolved.get("shape.md", "light");
  const gap = resolved.get("spacing.lg", "light");
  return <div className={styles.columns}>
    <div className={styles.fields}>
      <NumberField label="Corner radius" value={radius.value} bounds={radiusField}
        onCommit={value => setFoundation(current => editFoundation(current, { kind: "set-value", domain: "shape", token: "md", value }))} />
      <NumberField label="Spacing" value={gap.value} bounds={spacingField}
        onCommit={value => setFoundation(current => editFoundation(current, { kind: "set-value", domain: "spacing", token: "lg", value }))} />
    </div>
    <section className={styles.specimen} aria-label="Shape and spacing specimen">
      <h2>Shape sample</h2>
      <div className={styles.shapes} style={{ gap: tokenToCss(gap) }}>
        {["First", "Second"].map(label => <div key={label} style={{ borderRadius: tokenToCss(radius) }}>{label}</div>)}
      </div>
    </section>
  </div>;
}

const panels = { colors: Colors, typography: Typography, spacing: Spacing };

export default function Studio({ foundation }: { foundation: FoundationId }) {
  const [reset, setReset] = useState(0);
  const Panel = panels[foundation];
  return <div className={styles.shell}>
    <a className={styles.skip} href="#foundation-main">Skip to foundation preview</a>
    <header className={styles.header}>
      <Link className={styles.brand} href="/">bambiui</Link>
      <nav className={styles.nav} aria-label="Foundations">
        {foundationIds.map(id => <Link key={id} href={`/${id}`} aria-current={id === foundation ? "page" : undefined}>{foundationLabels[id]}</Link>)}
      </nav>
      <StudioRecoveryLink />
    </header>
    <main id="foundation-main" tabIndex={-1} className={styles.main}>
      <p className={styles.kicker}>Foundation studio · transition preview</p>
      <h1>{foundationLabels[foundation]}</h1>
      <p>These previews are temporary and reset on navigation or reload. Legacy records are not loaded or changed. The first native styling release will support Base UI only. Native styling and design export are not available in Studio yet.</p>
      <Panel key={reset} />
      <Button type="button" onClick={() => setReset(count => count + 1)}>Reset preview</Button>
    </main>
  </div>;
}
