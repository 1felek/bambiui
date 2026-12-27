"use client";
import { Fragment } from "react";
import { colorTokenKeys, type ColorTokenKey } from "./foundation/color-engine.ts";
import type { FontFamily } from "./foundation/schema.ts";
import { radiusField, spacingField, typographyNumericFields, type NumericBounds } from "./foundation/units.ts";
import { byId, contrastGoals, contrasts, fontList, literal, modes, ratioText, refs, section, sections, shadowLimits, value, type Component, type Contrast, type Design, type Mode, type Resolved, type Shadow, type Token, type TokenValue } from "./core.ts";
import { BackButton, ColorPicker, DraftText, KeepFocus, NumberInput, NumberRow, parseHex, Slider, TokenName } from "./controls";
import { edit, setBrandColor, show, useStudio } from "./store";
import styles from "./studio.module.css";

const ContrastRow = ({ text, fill, ratio, low, mode }: Contrast & { mode?: Mode }) =>
  <div className={styles.contrast} data-low={low || undefined}><span>{text} / {fill}{mode && `, ${mode}`}</span><b>{ratioText(ratio)} {low ? "too low" : "ok"}</b></div>;

/** What is hard to read in one component, in both modes. It has many pairs, so only the low ones are listed. */
function ComponentContrast({ component, design, colors }: { component: Component; design: Design; colors: Resolved }) {
  const low = modes.flatMap(mode => contrasts(design, colors[mode], component.id).filter(pair => pair.low).map(pair => ({ ...pair, mode })));
  return low.length > 0 && <>
    <h2>Hard to read</h2>
    <p className={styles.hint}>{contrastGoals}</p>
    {low.map(pair => <ContrastRow key={`${pair.text} ${pair.fill} ${pair.mode}`} {...pair} />)}
  </>;
}

function ColorPanel({ design, colors, mode }: { design: Design; colors: Resolved; mode: Mode }) {
  const overrides = design.foundation.color.overrides[mode];
  const change = (key: ColorTokenKey, color: string) => edit(d => { d.foundation.color.overrides[mode][key] = color; }, `${mode}.${key}`);
  const { source } = design.foundation.color;
  return <>
    <h2>Brand color</h2>
    <p className={styles.hint}>The other colors are generated from it, for light and dark.</p>
    <div className={styles.row}>
      <label htmlFor="brand-hex">source</label>
      <span className={styles.ctl}>
        <ColorPicker id="brand" label="Brand color" value={source} onChange={setBrandColor} />
        <DraftText id="brand-hex" label="Brand color hex" value={source} maxLength={7} parse={parseHex} onCommit={setBrandColor} />
      </span>
    </div>
    <h2>Color, {mode} mode</h2>
    <p className={styles.hint}>Generated from the brand color. A color you change applies to {mode} mode only.</p>
    {colorTokenKeys.map(key => <div className={styles.row} key={`${mode}.${key}`}>
      <label htmlFor={`c-${key}`}><TokenName>{key}</TokenName></label>
      <span className={styles.ctl}>
        {key in overrides && <BackButton name={key} title="Back to generated" onClick={() => edit(d => { delete d.foundation.color.overrides[mode][key]; })} />}
        <ColorPicker label={`${key} picker`} value={colors[mode][`color.${key}`]} onChange={color => change(key, color)} />
        <DraftText id={`c-${key}`} label={key} value={colors[mode][`color.${key}`]} maxLength={7} parse={parseHex} rule={`${key} must be a color such as #1a2b3c.`} onCommit={color => change(key, color)} />
      </span>
    </div>)}
    <h2>Contrast</h2>
    <p className={styles.hint}>Text should reach at least 4.5:1.</p>
    {contrasts(design, colors[mode]).map(pair => <ContrastRow key={`${pair.text} ${pair.fill}`} {...pair} text={pair.text.slice(6)} fill={pair.fill.slice(6)} />)}
  </>;
}

function SizePanel({ design, domain, title, hint, limits }: { design: Design; domain: "spacing" | "shape"; title: string; hint: string; limits: NumericBounds }) {
  return <>
    <h2>{title}</h2><p className={styles.hint}>{hint}</p>
    {(["sm", "md", "lg"] as const).map(key => <NumberRow key={key} id={`f-${key}`} label={key} value={design.foundation[domain][key]} min={limits.min} max={limits.max}
      onChange={next => edit(d => { d.foundation[domain][key] = next; }, `${domain}.${key}`)} />)}
  </>;
}

const typeSteps = [["fontSize", 1], ["fontWeight", 100], ["lineHeight", 0.05], ["letterSpacing", 0.1]] as const;

function TypePanel({ design }: { design: Design }) {
  const type = design.foundation.typography;
  return <>
    <h2>Type</h2><p className={styles.hint}>The base every component starts from.</p>
    <div className={styles.row}><label htmlFor="f-family">fontFamily</label><span className={styles.ctl}>
      <select id="f-family" value={type.fontFamily} onChange={e => edit(d => { d.foundation.typography.fontFamily = e.target.value as FontFamily; })}>
        {["system", "serif", "mono"].map(name => <option key={name}>{name}</option>)}
      </select></span></div>
    {typeSteps.map(([key, step]) => <NumberRow key={key} id={`f-${key}`} label={key} value={type[key]} min={typographyNumericFields[key].min} max={typographyNumericFields[key].max} step={step} whole={key === "fontWeight"}
      onChange={next => edit(d => { d.foundation.typography[key] = next; }, `type.${key}`)} />)}
  </>;
}

function ShadowFields({ id, shadow, onChange }: { id: string; shadow: Shadow; onChange: (shadow: Shadow) => void }) {
  return <div className={styles.sub}>
    {Object.entries(shadowLimits).map(([key, [min, max]]) => <NumberRow key={key} id={`${id}-${key}`} label={key} value={shadow[key as keyof typeof shadowLimits]} min={min} max={max}
      onChange={next => onChange({ ...shadow, [key]: next })} />)}
    <div className={styles.row}><label htmlFor={`${id}-color`}>color</label><span className={styles.ctl}><ColorPicker id={`${id}-color`} value={shadow.color} onChange={color => onChange({ ...shadow, color })} /></span></div>
  </div>;
}

function TokenRow({ component, token, design, colors, mode }: { component: Component; token: Token; design: Design; colors: Resolved; mode: Mode }) {
  const { key, type } = token, id = `t-${key}`, current = value(design, component.id, key);
  const change = (next: TokenValue) => edit(d => { (d.components[component.id] ??= {})[key] = next; }, `${component.id}.${key}`);
  const back = key in (design.components[component.id] ?? {}) && <BackButton name={key} title="Back to default" onClick={() => edit(d => {
    const own = d.components[component.id];
    delete own[key];
    if (!Object.keys(own).length) delete d.components[component.id];
  })} />;
  const limits = { min: token.min ?? 0, max: token.max ?? 100, step: token.step ?? 1 };
  if (type === "size") return <NumberRow id={id} label={key} value={current as number} {...limits} onChange={change} back={back} />;

  const options = refs[type], custom = typeof current !== "string" || !options.includes(current);
  const numeric = custom && typeof current === "number";
  return <>
    <div className={styles.row}>
      <label htmlFor={id}><TokenName>{key}</TokenName></label>
      <span className={styles.ctl}>
        {back}
        {type === "color" && (custom
          ? <ColorPicker label={`${key} picker`} value={current as string} onChange={change} />
          : <i className={styles.dot} style={current === "transparent" ? undefined : { background: colors[mode][current as string] }} />)}
        {numeric && <NumberInput label={`${key} value`} value={current} {...limits} onChange={change} />}
        <select id={id} aria-label={key} data-narrow={numeric || undefined} value={custom ? "custom" : current as string}
          onChange={e => change(e.target.value === "custom" ? literal(design, current, mode, type) : e.target.value)}>
          {options.map(ref => <option key={ref}>{ref}</option>)}
          {type !== "line" && <option value="custom">Custom</option>}
        </select>
      </span>
    </div>
    {numeric && <div className={styles.row}><Slider label={key} value={current} {...limits} onChange={change} /></div>}
    {custom && type === "font" && <div className={styles.row}><DraftText className={styles.font} label={`${key} names`} value={current as string} maxLength={120}
      parse={text => fontList.test(text.trim()) ? text.trim() : null} rule={`${key} must be font names with commas between them: letters, digits, spaces and hyphens, starting with a letter.`} onCommit={change} /></div>}
    {custom && type === "shadow" && <ShadowFields id={id} shadow={current as Shadow} onChange={change} />}
  </>;
}

function ComponentPanel({ component, closed, ...context }: { component: Component; closed: string[]; design: Design; colors: Resolved; mode: Mode }) {
  const own = context.design.components[component.id] ?? {}, needs = component.needs ?? [];
  return <>
    <h2>{component.name} properties</h2>
    {component.library && <p className={styles.hint}>Base UI has no {component.name.toLowerCase()}. The plain variants are only markup and classes, the interactive ones also use <code>{component.library}</code>.</p>}
    {needs.length > 0 && <p className={styles.hint}>Uses {needs.map((id, i) => <Fragment key={id}>{i > 0 && (i === needs.length - 1 ? " and " : ", ")}<b>{byId.get(id)!.name}</b></Fragment>)}. Change {needs.length > 1 ? "those on their" : "that on its"} own page.</p>}
    {Object.keys(own).length > 0
      ? <p><button type="button" className={styles.btn} onClick={() => edit(d => { delete d.components[component.id]; })}>Reset {component.name}</button></p>
      : <p className={styles.hint}>Changes apply to every variant.</p>}
    <ComponentContrast component={component} design={context.design} colors={context.colors} />
    {sections.map(name => {
      const tokens = component.tokens.filter(token => section(token) === name), changed = tokens.filter(({ key }) => key in own).length;
      if (!tokens.length) return null;
      const open = !closed.includes(name);
      return <details key={name} open={open}>
        <summary onClick={e => { e.preventDefault(); show({ closed: open ? [...closed, name] : closed.filter(other => other !== name) }); }}>{name}{changed > 0 && <i>{changed} changed</i>}</summary>
        <div>{tokens.map(token => <TokenRow key={token.key} component={component} token={token} {...context} />)}</div>
      </details>;
    })}
  </>;
}

const heading = () => {
  const title = document.querySelector<HTMLElement>(`.${styles.props} > h2`);
  if (title) title.tabIndex = -1;
  return title;
};
const fieldIn = (row: Element) => row.querySelector("label")?.control;

/** For the skip link: the first field in view, or the heading when every section is closed. */
export const firstField = () => {
  const row = [...document.querySelectorAll(`.${styles.props} .${styles.row}`)].find(row => !row.closest("details:not([open])"));
  return row && fieldIn(row) || heading();
};

/** After "×" or a change of the control itself, the field of that row. Otherwise the heading. */
function next(control: Element) {
  const row = control.closest(`.${styles.row}`);
  return control.closest(`.${styles.props}`) && (() => row?.isConnected && fieldIn(row) || heading());
}

export function PropertyPanel({ colors }: { colors: Resolved }) {
  const { opened, design, sel, mode: preview, closed } = useStudio();
  const mode = preview === "dark" ? "dark" : "light", component = byId.get(sel);
  // Another system starts with fresh controls. The copy a first change makes keeps them, or the control in use would lose its focus and drag.
  return <KeepFocus next={next}><div className={styles.props} key={`${opened} ${sel}`} data-panel>
    {component ? <ComponentPanel component={component} closed={closed} design={design} colors={colors} mode={mode} />
      : sel === "color" ? <ColorPanel design={design} colors={colors} mode={mode} />
      : sel === "spacing" ? <SizePanel design={design} domain="spacing" title="Spacing" hint="Padding and gaps in components come from these three steps, in px." limits={spacingField} />
      : sel === "shape" ? <SizePanel design={design} domain="shape" title="Corners" hint="sm is for controls, md for popups, lg for dialogs, in px." limits={radiusField} />
      : <TypePanel design={design} />}
  </div></KeepFocus>;
}
