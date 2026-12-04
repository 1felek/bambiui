"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { brandColor } from "./brand";
import { generatePalette, type PaletteMode } from "./color-engine";
import { StudioRecoveryLink } from "./compatibility/studio-recovery-link";
import { Button } from "./controls";
import { checkContrastPair } from "./editor/color-math";
import { baseFontSizeField, numericCssValue, parseNumericDraft, spacingShapeFields, typographyFields } from "./editor/numeric-values";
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
  const [color, setColor] = useState(brandColor);
  const [mode, setMode] = useState<PaletteMode>("light");
  const palette = useMemo(() => generatePalette(color), [color]);
  const { tokens } = palette[mode];
  const pairs = [
    ["Text on background", tokens.foreground, tokens.background],
    ["Text on primary", tokens.onPrimary, tokens.primary],
  ] as const;
  return <div className={styles.columns}>
    <div className={styles.fields}>
      <label className={styles.field}>Palette source<input type="color" value={color} onChange={e => setColor(e.target.value)} /></label>
      <label className={styles.field}>Color mode<select value={mode} onChange={e => setMode(e.target.value === "dark" ? "dark" : "light")}><option value="light">Light</option><option value="dark">Dark</option></select></label>
    </div>
    <section className={styles.specimen} aria-label="Generated colors" style={{ background: tokens.background, color: tokens.foreground }}>
      <h2>Palette</h2>
      <ul className={styles.swatches}>{colorSamples.map(role => <li key={role}>
        <span aria-hidden="true" className={styles.swatch} style={{ background: tokens[role], borderColor: tokens.border }} />
        <span>{role} <code>{tokens[role]}</code></span>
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
  const [size, setSize] = useState(16);
  const [lineHeight, setLineHeight] = useState(1.5);
  return <div className={styles.columns}>
    <div className={styles.fields}>
      <NumberField label="Base font size" value={size} bounds={baseFontSizeField} onCommit={setSize} />
      <NumberField label="Line height" value={lineHeight} bounds={typographyFields.lineHeight} unit="" onCommit={setLineHeight} />
    </div>
    <section className={styles.specimen} aria-label="Typography specimen">
      <h2>Text sample</h2>
      <p style={{ fontSize: numericCssValue(size, baseFontSizeField) ?? undefined, lineHeight: numericCssValue(lineHeight, typographyFields.lineHeight) ?? undefined }}>Good typography gives every line room to breathe. Adjust the base size and line height to see how they affect this sample.</p>
    </section>
  </div>;
}

function Spacing() {
  const [radius, setRadius] = useState(12);
  const [gap, setGap] = useState(16);
  return <div className={styles.columns}>
    <div className={styles.fields}>
      <NumberField label="Corner radius" value={radius} bounds={spacingShapeFields.radius} onCommit={setRadius} />
      <NumberField label="Spacing" value={gap} bounds={spacingShapeFields.gap} onCommit={setGap} />
    </div>
    <section className={styles.specimen} aria-label="Shape and spacing specimen">
      <h2>Shape sample</h2>
      <div className={styles.shapes} style={{ gap: numericCssValue(gap, spacingShapeFields.gap) ?? undefined }}>
        {["First", "Second"].map(label => <div key={label} style={{ borderRadius: numericCssValue(radius, spacingShapeFields.radius) ?? undefined }}>{label}</div>)}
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
      <p>These previews are temporary and reset on navigation or reload. Legacy records are not loaded or changed. Native Base UI and Radix styling and design export are not available yet.</p>
      <Panel key={reset} />
      <Button type="button" onClick={() => setReset(count => count + 1)}>Reset preview</Button>
    </main>
  </div>;
}
