"use client";

import { useState } from "react";
import { Button } from "../controls";
import { NumberField } from "../editor/number-field";
import { colorTokenKeys, type ColorTokenKey } from "../foundation/color-engine";
import { checkContrastPair } from "../foundation/color-math";
import type { FoundationChange } from "../foundation/operations";
import type { FoundationMode, FoundationResolver } from "../foundation/resolve";
import type { FoundationDocument, FoundationDomain } from "../foundation/schema";
import { radiusField, spacingField, typographyNumericFields } from "../foundation/units";
import shared from "../studio.module.css";
import styles from "./workspace.module.css";

type EditorProps = {
  foundation: FoundationDocument;
  resolved: FoundationResolver;
  mode: FoundationMode;
  onEdit: (change: FoundationChange) => void;
};

function ColorField({ label, value, onApply, onReset, canReset = true }: {
  label: string;
  value: string;
  onApply: (color: string) => void;
  onReset: () => void;
  canReset?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const hex = draft ?? value;
  const valid = /^#[a-f\d]{6}$/i.test(hex);
  return <form className={styles.token} onSubmit={event => {
    event.preventDefault();
    if (valid && draft !== null) { onApply(hex); setDraft(null); }
  }} onKeyDown={event => { if (event.key === "Escape") setDraft(null); }}>
    <label className={shared.field}>{label}
      <input type="text" value={hex} maxLength={7} spellCheck={false} aria-invalid={!valid || undefined} onChange={event => setDraft(event.target.value)} />
    </label>
    <div className={styles.actions}>
      <input type="color" aria-label={`Pick ${label.toLowerCase()}`} value={valid ? hex.toLowerCase() : value} onChange={event => setDraft(event.target.value)} />
      <Button type="submit" disabled={draft === null || !valid}>Apply {label.toLowerCase()}</Button>
      <Button type="button" disabled={!canReset && draft === null} onClick={() => { onReset(); setDraft(null); }}>Reset {label.toLowerCase()}</Button>
    </div>
    {!valid && <small role="status">Use a color in #rrggbb format.</small>}
  </form>;
}

function ColorEditor({ foundation, resolved, mode, onEdit }: EditorProps) {
  const [token, setToken] = useState<ColorTokenKey>("primary");
  const color = (key: ColorTokenKey) => resolved.get(`color.${key}`, mode).value;
  const pairs = [["Text on background", color("foreground"), color("background")], ["Text on primary", color("onPrimary"), color("primary")]] as const;
  const override = foundation.color.overrides[mode][token];
  return <>
    <ColorField label="Palette source" value={foundation.color.source}
      onApply={value => onEdit({ kind: "set-color-source", value })}
      onReset={() => onEdit({ kind: "reset-token", domain: "color", token: "source" })} />
    <label className={shared.field}>Semantic color
      <select value={token} onChange={e => setToken(e.target.value as ColorTokenKey)}>
        {colorTokenKeys.map(key => <option key={key} value={key}>{key}</option>)}
      </select>
    </label>
    <p>{mode === "light" ? "Light" : "Dark"} · {override === undefined ? "Generated" : "Override"}</p>
    <ColorField key={`${mode}/${token}`} label="Semantic color value" value={color(token)} canReset={override !== undefined}
      onApply={value => onEdit({ kind: "set-color-override", mode, token, value })}
      onReset={() => onEdit({ kind: "remove-color-override", mode, token })} />
    <ul className={shared.swatches} aria-label="Semantic colors">
      {colorTokenKeys.map(key => <li key={key}><span aria-hidden="true" className={shared.swatch} style={{ background: color(key), borderColor: color("border") }} />
        <span>{key} <code>{color(key)}</code></span></li>)}
    </ul>
    <details><summary>Contrast for two color pairs</summary><ul>{pairs.map(([label, foreground, background]) => {
      const { ratio, passes } = checkContrastPair(foreground, background);
      return <li key={label}>{label}: {ratio.toFixed(2)}:1 ({passes ? "meets" : "below"} 4.5:1)</li>;
    })}</ul><p>These results apply only to the listed opaque color pairs.</p></details>
  </>;
}

const sizes = { sm: "Small", md: "Medium", lg: "Large" } as const;
const typographyLabels = { fontSize: "Base font size", fontWeight: "Font weight", lineHeight: "Line height", letterSpacing: "Letter spacing" } as const;
const typographyKeys = ["fontSize", "fontWeight", "lineHeight", "letterSpacing"] as const;

export const domainLabels = { color: "Color", spacing: "Spacing", shape: "Shape", typography: "Typography" } as const;
export const domains = ["color", "spacing", "shape", "typography"] as const;

export function FoundationEditor({ domain, ...props }: EditorProps & { domain: FoundationDomain }) {
  const { foundation, onEdit } = props;
  return <>
    {domain === "color" && <ColorEditor {...props} />}
    {(domain === "spacing" || domain === "shape") && (["sm", "md", "lg"] as const).map(token => {
      const label = `${sizes[token]} ${domain === "spacing" ? "spacing" : "radius"}`;
      const value = foundation[domain][token];
      return <div key={token} className={styles.token}>
        <NumberField label={label} value={value} bounds={domain === "spacing" ? spacingField : radiusField}
          onCommit={value => onEdit({ kind: "set-value", domain, token, value })}
          onReset={() => onEdit({ kind: "reset-token", domain, token })} />
      </div>;
    })}
    {domain === "typography" && <>
      <div className={styles.token}>
        <label className={shared.field}>Font family<select value={foundation.typography.fontFamily} onChange={event => {
          const value = event.target.value;
          if (value === "system" || value === "serif" || value === "mono") onEdit({ kind: "set-value", domain, token: "fontFamily", value });
        }}><option value="system">System</option><option value="serif">Serif</option><option value="mono">Monospace</option></select></label>
        <Button type="button" onClick={() => onEdit({ kind: "reset-token", domain, token: "fontFamily" })}>Reset font family</Button>
      </div>
      {typographyKeys.map(token => <div key={token} className={styles.token}>
        <NumberField label={typographyLabels[token]} value={foundation.typography[token]} bounds={typographyNumericFields[token]}
          unit={typographyNumericFields[token].unit} integer={token === "fontWeight"} onCommit={value => onEdit({ kind: "set-value", domain, token, value })}
          onReset={() => onEdit({ kind: "reset-token", domain, token })} />
      </div>)}
    </>}

  </>;
}
