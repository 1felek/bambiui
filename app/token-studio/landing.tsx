"use client";
import Link from "next/link";
import { useMemo, type ComponentType } from "react";
import { fontFamilyCss } from "../studio/foundation/schema.ts";
import { byId, resolve, stops } from "./core.ts";
import { ColorPicker, DraftText, parseHex } from "./controls";
import * as button from "./examples/button";
import * as select from "./examples/select";
import * as slider from "./examples/slider";
import * as switches from "./examples/switch";
import * as table from "./examples/table";
import * as tabs from "./examples/tabs";
import * as toggleGroup from "./examples/toggle-group";
import { LiveStyles } from "./live-styles";
import { Mark } from "./mark";
import { SiteFooter, SiteHeader } from "./site-nav";
import { openSystem, setBrandColor, show, useStudio } from "./store";
import page from "./studio.module.css";
import styles from "./landing.module.css";

const seeds = ["#e8673c", "#2563eb", "#7a3cc8", "#0f8a6d", "#d6336c", "#3f3f46"];
/** Real components on the page. A name opens that component in the studio. */
const samples: [id: string, examples: ComponentType[]][] = [
  ["button", [button.Default, button.Soft, button.Outline]], ["tabs", [tabs.Default]], ["select", [select.Multiple]], ["slider", [slider.WithLabelAndValue]],
  ["switch", [switches.Default, switches.Off]], ["toggle-group", [toggleGroup.Default]], ["table", [table.SelectableRows]],
];

/** Every saved system, each drawn with its own color, corners and font. */
function Systems() {
  const { id, systems } = useStudio();
  return <div className={styles.systems} role="group" aria-labelledby="systems">
    <span id="systems">Design system</span>
    {systems.map(({ id: own, name, design: { foundation: { color, shape, typography } } }) => <button type="button" key={own} aria-pressed={own === id} title={name} onClick={() => openSystem(own)}
      style={{ borderRadius: Math.min(shape.md, 20), fontFamily: typography.fontFamily === "system" ? undefined : fontFamilyCss[typography.fontFamily] }}><i style={{ background: color.source }} /><span>{name}</span></button>)}
  </div>;
}

function BrandColor({ value }: { value: string }) {
  return <div className={styles.seed}>
    <label htmlFor="brand">Brand color</label>
    <ColorPicker id="brand" value={value} onChange={setBrandColor} />
    <DraftText label="Brand color hex" value={value} maxLength={7} parse={parseHex} onCommit={setBrandColor} />
    {seeds.map(seed => <button type="button" key={seed} style={{ background: seed }} aria-label={`Use ${seed}`} title={seed} onClick={() => setBrandColor(seed)} />)}
  </div>;
}

export function Landing({ fontClassName }: { fontClassName: string }) {
  const { design } = useStudio();
  const colors = useMemo(() => resolve(design).light, [design]);
  return <div className={`${page.page} ${fontClassName}`} style={{ "--p": colors["color.primary"], "--on": colors["color.onPrimary"] } as React.CSSProperties}>
    <LiveStyles design={design} />
    <SiteHeader />
    <main>
      <div className={styles.hero}><div className={styles.wrap}>
        <Mark className={styles.deer} />
        <h1>Design tokens for Base UI</h1>
        <p>Pick a design system and a brand color, set the spacing, corners and type, and see the result on real Base UI components.</p>
        <Systems />
        <BrandColor value={design.foundation.color.source} />
        <Link className={styles.go} href="/studio">Open the studio</Link>
      </div></div>
      <div className={styles.ramp} aria-hidden>{stops.map(stop => <i key={stop} style={{ background: colors[`colorScale.primary.${stop}`] }} />)}</div>
      <section className={styles.sample} data-bui-mode="light"><div className={styles.wrap}>
        <h2>Real components, your tokens</h2>
        <div className={styles.grid}>{samples.map(([id, examples]) => <div key={id} className={byId.get(id)!.wide ? styles.wide : undefined}>
          <Link className={styles.name} href="/studio" aria-label={`${byId.get(id)!.name}: open in the studio`} onClick={() => show({ sel: id })}>{byId.get(id)!.name}</Link>
          <div className={styles.examples}>{examples.map((Example, i) => <div key={i} data-bui-preview className={examples.length > 1 || id === "toggle-group" ? undefined : styles.fill}><Example /></div>)}</div>
        </div>)}</div>
      </div></section>
      <section className={styles.how}><div className={styles.wrap}>
        <h2>From one color to your project</h2>
        <ol>
          <li><b>Set the foundations.</b> One brand color generates light and dark palettes. Spacing, corners and type are three steps each.</li>
          <li><b>Tune each component.</b> Typography, spacing, corners, border and shadow, for all 37 Base UI component families and for basics Base UI doesn&apos;t have, such as Card, Badge and Table.</li>
          <li><b>Take the files.</b> CSS, Tailwind v4, JSON or W3C design tokens, with a React example of every variant.</li>
        </ol>
      </div></section>
    </main>
    <SiteFooter />
  </div>;
}
