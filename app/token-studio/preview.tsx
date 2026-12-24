"use client";
import { Component, memo, useEffect, type ReactNode } from "react";
import { byId, groups, type Mode } from "./core.ts";
import { examples } from "./examples";
import { openPopups } from "./popups";
import { show } from "./store";
import styles from "./studio.module.css";

/** One broken example must not take the studio down with it. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p className={styles.failed}>This example failed to render.</p> : this.props.children; }
}

const Live = memo(function Live({ id, name }: { id: string; name: string }) {
  const Example = examples[id][name];
  return <Boundary><Example /></Boundary>;
});

const words = (name: string) => {
  const spaced = name.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced[0].toUpperCase() + spaced.slice(1);
};

/** Popups are portaled to <body>, so it takes the mode of the stage in use. */
const takeMode = (mode: Mode) => () => { document.body.dataset.buiMode = mode; };

function Stage({ sel, mode, variants }: { sel: string; mode: Mode; variants: Record<string, string[]> }) {
  const enter = takeMode(mode), component = byId.get(sel);
  return <div className={styles.stage} data-bui-mode={mode} onPointerEnter={enter} onFocusCapture={enter}
    onClickCapture={e => { if ((e.target as Element).closest('a[href^="#"]')) e.preventDefault(); /* example links go nowhere */ }}>
    {component
      ? <div className={styles.grid} key={sel}>
        {openPopups[sel] && <div className={styles.wide}><div className={styles.name}>Popup, drawn open</div><div className={styles.open} aria-hidden data-bui-preview>{openPopups[sel]}</div></div>}
        {variants[sel].map(name => <div key={name} className={component.wide ? styles.wide : undefined} data-variant-name={name}>
          <div className={styles.name}>{words(name)}</div><div data-bui-preview><Live id={sel} name={name} /></div>
        </div>)}
      </div>
      : groups.map(([group, ids]) => <section key={group}><h3>{group}</h3><div className={styles.board}>
        {ids.map(id => <div key={id} className={styles.spec}>
          <button type="button" className={styles.name} aria-label={`${byId.get(id)!.name}: show variants`} onClick={() => show({ sel: id })}>{byId.get(id)!.name}</button>
          <div data-bui-preview><Live id={id} name="Default" /></div>
        </div>)}
      </div></section>)}
  </div>;
}

export function Stages({ modes, ...props }: { sel: string; modes: Mode[]; variants: Record<string, string[]> }) {
  const [first] = modes;
  useEffect(() => {
    document.body.dataset.buiMode = first;
    return () => { delete document.body.dataset.buiMode; };
  }, [first]);
  return <div className={styles.canvas} key={props.sel}>{modes.map(mode => <Stage key={mode} mode={mode} {...props} />)}</div>;
}
