"use client";
import Link from "next/link";
import { useMemo, useState, type ComponentType } from "react";
import { productDescription, productTitle } from "../product-copy";
import { fontFamilyCss } from "./foundation/schema.ts";
import { byId, resolve, stops } from "./core.ts";
import { agentCommand, Code } from "./code";
import { ColorPicker, DraftText, parseHex } from "./controls";
import * as button from "./components/examples/button";
import * as select from "./components/examples/select";
import * as slider from "./components/examples/slider";
import * as switches from "./components/examples/switch";
import * as table from "./components/examples/table";
import * as tabs from "./components/examples/tabs";
import * as toggleGroup from "./components/examples/toggle-group";
import { LiveStyles } from "./live-styles";
import { Mark } from "./mark";
import { SiteFooter, SiteHeader } from "./site-nav";
import { starters } from "./starters.ts";
import { startWith } from "./store";
import page from "./studio.module.css";
import styles from "./landing.module.css";

const seeds = ["#e8673c", "#2563eb", "#7a3cc8", "#0f8a6d", "#d6336c", "#3f3f46"];
/** Real components on the page. A name opens that component in the studio. */
const samples: [id: string, examples: ComponentType[]][] = [
  ["button", [button.Default, button.Soft, button.Outline]], ["tabs", [tabs.Default]], ["select", [select.Multiple]], ["slider", [slider.WithLabelAndValue]],
  ["switch", [switches.Default, switches.Off]], ["toggle-group", [toggleGroup.Default]], ["table", [table.SelectableRows]],
];

const designs = starters.map(({ id, name, design }) => ({ id, name, design: design() }));

/** The starters, each drawn with its own color, corners and font. The reader's own systems are in the studio. */
function Systems({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  return <div className={styles.systems} role="group" aria-labelledby="systems">
    <span id="systems">Design system</span>
    {designs.map(({ id: own, name, design: { foundation: { color, shape, typography } } }) => <button type="button" key={own} aria-pressed={own === id} title={name} onClick={() => onPick(own)}
      style={{ borderRadius: Math.min(shape.md, 20), fontFamily: typography.fontFamily === "system" ? undefined : fontFamilyCss[typography.fontFamily] }}><i style={{ background: color.source }} /><span>{name}</span></button>)}
  </div>;
}

function BrandColor({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return <div className={styles.seed}>
    <label htmlFor="brand">Brand color</label>
    <ColorPicker id="brand" value={value} onChange={onChange} />
    <DraftText label="Brand color hex" value={value} maxLength={7} parse={parseHex} onCommit={onChange} />
    {seeds.map(seed => <button type="button" key={seed} style={{ background: seed }} aria-label={`Use ${seed}`} title={seed} onClick={() => onChange(seed)} />)}
  </div>;
}

export function Landing({ fontClassName }: { fontClassName: string }) {
  // Only tried out here. Nothing is saved or copied until a link takes it to the studio.
  const [pick, setPick] = useState<{ id: string; color?: string } | null>(null);
  // A new object is a new pick, and becomes a system of its own. Choosing the same again is not.
  const choose = (id: string, color?: string) => setPick(now => now?.id === id && now.color === color ? now : { id, color });
  const { id, design: base } = designs.find(starter => starter.id === pick?.id) ?? designs[0], color = pick?.color ?? base.foundation.color.source;
  const design = useMemo(() => ({ ...base, foundation: { ...base.foundation, color: { ...base.foundation.color, source: color } } }), [base, color]);
  const colors = useMemo(() => resolve(design).light, [design]);
  return <div className={`${page.page} ${fontClassName}`} style={{ "--p": colors["color.primary"], "--on": colors["color.onPrimary"] } as React.CSSProperties}>
    <LiveStyles design={design} />
    <SiteHeader />
    <main>
      <div className={styles.hero}><div className={styles.wrap}>
        <Mark className={styles.deer} />
        <h1>{productTitle}</h1>
        <p>{productDescription}</p>
        <Systems id={id} onPick={id => choose(id)} />
        <BrandColor value={color} onChange={color => choose(id, color)} />
        <Link className={styles.go} href="/studio" onClick={() => startWith(pick)}>Open the studio</Link>
      </div></div>
      <div className={styles.ramp} aria-hidden>{stops.map(stop => <i key={stop} style={{ background: colors[`colorScale.primary.${stop}`] }} />)}</div>
      <section className={styles.sample} data-bui-mode="light"><div className={styles.wrap}>
        <h2>Real components, your tokens</h2>
        <div className={styles.grid}>{samples.map(([id, examples]) => <div key={id} className={byId.get(id)!.wide ? styles.wide : undefined}>
          <Link className={styles.name} href="/studio" aria-label={`${byId.get(id)!.name}: open in the studio`} onClick={() => startWith(pick, id)}>{byId.get(id)!.name}</Link>
          <div className={styles.examples}>{examples.map((Example, i) => <div key={i} className={examples.length > 1 || id === "toggle-group" ? undefined : styles.fill}><Example /></div>)}</div>
        </div>)}</div>
      </div></section>
      <section className={styles.how}><div className={styles.wrap}>
        <h2>From one color to your project</h2>
        <ol>
          <li><b>Set the foundations.</b> One brand color generates light and dark palettes. Spacing, corners and type are three steps each.</li>
          <li><b>Tune each component.</b> Typography, spacing, corners, border and shadow, for all 37 families of Base UI 1.8 and for basics Base UI doesn&apos;t have, such as Card, Badge and Table.</li>
          <li><b>Take the files.</b> CSS, Tailwind v4, JSON or W3C design tokens, and React components that you own, with examples of every variant.</li>
        </ol>
      </div></section>
      <section className={styles.agent} aria-labelledby="agent"><div className={styles.wrap}>
        <div>
          <h2 id="agent">Or tell your AI agent</h2>
          <p>Connect Claude Code, Codex, Cursor or another agent that supports MCP. Say what you want, watch it change in the studio, and undo what you don&apos;t like.</p>
          <p>“Create a calm, dense design system around #0f8a6d and show it in the studio.”</p>
        </div>
        <div>
          <h3>Add it to Claude Code</h3>
          <Code label="Claude Code command">{agentCommand}</Code>
          <p>It runs on your computer and changes nothing in the studio until you choose Connect. <Link href="/docs#agent">Other agents and how to use it</Link></p>
        </div>
      </div></section>
    </main>
    <SiteFooter />
  </div>;
}
