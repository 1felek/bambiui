"use client";

import { useMemo, useState } from "react";
import { colorScaleRoles, colorScaleStops, contrastRatio, generateColorScale, generatePalette, paletteRoles } from "../../studio/foundation/color-engine";
import styles from "./landing.module.css";

const brandPresets = ["#e8673c", "#2563eb", "#0f766e", "#7c3aed", "#db2777", "#ca8a04"];
const roleLabel = (role: string) => role[0].toUpperCase() + role.slice(1);

export function ColorDemo() {
  const [brand, setBrand] = useState(brandPresets[0]);
  const [text, setText] = useState(brand);
  const palette = useMemo(() => generatePalette(brand), [brand]);
  const scales = useMemo(() => colorScaleRoles.map(role => [role, generateColorScale(
    role === "neutral" ? palette.light.tokens.foreground : palette.light.roles[role].solid,
  )] as const), [palette]);
  const valid = /^#[\da-f]{6}$/i.test(text);
  const pick = (color: string) => { setText(color); setBrand(color.toLowerCase()); };
  return <div className={`${styles.grid} ${styles.body}`}>
    <span className={`${styles.metaCol} ${styles.rowLabel}`} aria-hidden="true">brand</span>
    <div className={`${styles.span4End} ${styles.brandRow}`}>
      <input type="color" className={styles.swatchInput} aria-label="Pick brand color" value={brand} onChange={event => pick(event.target.value)} />
      <input className={styles.hexInput} aria-label="Brand color hex" value={text} aria-invalid={!valid} spellCheck={false}
        onChange={event => { setText(event.target.value); if (/^#[\da-f]{6}$/i.test(event.target.value)) setBrand(event.target.value.toLowerCase()); }} />
      <div className={styles.presets} role="group" aria-label="Brand color presets">
        {brandPresets.map(color => <button key={color} type="button" aria-label={`Use ${color}`} aria-pressed={brand === color} style={{ background: color }} onClick={() => pick(color)} />)}
      </div>
    </div>
    <div className={`${styles.full} ${styles.tableRegion}`} role="region" aria-label="Generated palette" tabIndex={0}>
      <table className={styles.paletteTable}>
        <caption className={styles.srOnly}>Light palette generated from {brand}: seven roles, eleven steps each</caption>
        <colgroup><col className={styles.labelCol} /><col span={colorScaleStops.length} /></colgroup>
        <thead><tr><th scope="col"><span className={styles.srOnly}>Role</span></th>{colorScaleStops.map(stop => <th scope="col" key={stop}>{stop}</th>)}</tr></thead>
        <tbody>{scales.map(([role, scale]) => <tr key={role}>
          <th scope="row">{role}</th>
          {colorScaleStops.map(stop => <td key={stop} style={{ background: scale[stop] }} title={`${role} ${stop} · ${scale[stop]}`}><span className={styles.srOnly}>{scale[stop]}</span></td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <div className={`${styles.span4End} ${styles.roles}`}>
      {(["light", "dark"] as const).map(mode => <div key={mode} className={styles.roleSet} data-mode={mode}
        style={{ background: palette[mode].tokens.background, color: palette[mode].tokens.foreground }}>
        <h3>{mode === "light" ? "Light" : "Dark"} roles</h3>
        <ul>{paletteRoles.map(role => {
          const colors = palette[mode].roles[role];
          const ratio = contrastRatio(colors.onSolid, colors.solid);
          return <li key={role} className={styles.roleRow}>
            <span className={styles.chip} style={{ background: colors.solid, color: colors.onSolid }} aria-hidden="true">Aa</span>
            <span>{roleLabel(role)}</span>
            <code>{colors.solid}</code>
            <code title="Contrast of the shown text on its fill">{ratio.toFixed(2)}:1</code>
          </li>;
        })}</ul>
      </div>)}
    </div>
  </div>;
}
