"use client";

import { useState } from "react";
import { editFoundation } from "../studio/foundation/operations";
import type { FoundationMode } from "../studio/foundation/resolve";
import { createFoundation } from "../studio/foundation/schema";
import { nativePreviews, previewBindings, previewMetadata } from "../studio/preview/catalog";
import { NativePreview } from "../studio/preview/native-preview";
import { createStyleOverrides, resetStyleOverride, setStyleOverride, type StyleTarget } from "../studio/style/overrides";
import styles from "./lab.module.css";

const defaultFoundation = createFoundation();
const emptyStyles = createStyleOverrides();
const nativeLibraries: Record<string, string> = { "base-ui": "Base UI", "radix-primitives": "Radix Primitives" };
const host = { metadata: previewMetadata, registry: previewBindings };

function ProbeCard({ library, id, name, capabilities }: (typeof nativePreviews)[number]) {
  const [mode, setMode] = useState<FoundationMode>("light");
  const [visible, setVisible] = useState(true);
  return <section className={styles.card} data-probe={`${library}/${id}`}>
    <h2>{nativeLibraries[library] ?? library} {name}</h2>
    <p>{capabilities} part/state field entries</p>
    <div className={styles.controls}>
      <button type="button" data-change-mode onClick={() => setMode(value => value === "light" ? "dark" : "light")}>Use {mode === "light" ? "dark" : "light"} mode</button>
      <button type="button" data-toggle-probe onClick={() => setVisible(value => !value)}>{visible ? "Unmount" : "Mount"} specimen</button>
    </div>
    {visible && <NativePreview {...host} library={library} component={id} foundation={defaultFoundation} overrides={emptyStyles} mode={mode} />}
  </section>;
}

// Explicit integration fixture only. The generic preview path and gallery do not
// derive layout, props, or override policy from this particular component.
const scopedExampleTarget = {
  library: "base-ui", component: "switch", part: "root", state: "checked", field: "background-color", mode: "all",
} as const satisfies StyleTarget;
const innerFoundation = editFoundation(defaultFoundation, { kind: "set-color-override", mode: "dark", token: "primary", value: "#445566" });

function IsolationFixture() {
  const [foundation, setFoundation] = useState(defaultFoundation);
  const [overrides, setOverrides] = useState(emptyStyles);
  return <section className={styles.card} data-isolation-fixture>
    <h2>Isolation fixture</h2>
    <p>Live switches with independent theme scopes. The buttons exercise authored data; they do not change native checked state.</p>
    <div className={styles.controls}>
      <button type="button" data-fixture-foundation onClick={() => setFoundation(current => editFoundation(current, { kind: "set-color-override", mode: "light", token: "primary", value: "#146c43" }))}>Change foundation</button>
      <button type="button" data-fixture-override onClick={() => setOverrides(current => setStyleOverride(previewMetadata, current, { target: scopedExampleTarget, value: { kind: "literal", value: "#742460" } }))}>Apply Base UI override</button>
      <button type="button" data-fixture-reset onClick={() => setOverrides(current => resetStyleOverride(previewMetadata, current, scopedExampleTarget))}>Reset Base UI override</button>
    </div>
    <div data-fixture="outer">
      <h3>Base UI outer (Light)</h3>
      <NativePreview {...host} library="base-ui" component="switch" foundation={foundation} overrides={overrides} mode="light">
        <div data-fixture="inner">
          <h3>Nested Base UI (Dark, independent foundation)</h3>
          <NativePreview {...host} library="base-ui" component="switch" foundation={innerFoundation} overrides={emptyStyles} mode="dark" />
        </div>
      </NativePreview>
    </div>
    <div data-fixture="other-library">
      <h3>Radix (Light, same authored snapshots as outer)</h3>
      <NativePreview {...host} library="radix-primitives" component="switch" foundation={foundation} overrides={overrides} mode="light" />
    </div>
  </section>;
}

export function PreviewLab() {
  return <main className={styles.main}>
    <h1>Native preview architecture</h1>
    <p>Internal engineering probes. The MVP targets Base UI only. The live Radix Primitives specimens are regression fixtures, not product support.</p>
    <div className={styles.grid}>
      {nativePreviews.map(specimen => <ProbeCard key={`${specimen.library}/${specimen.id}`} {...specimen} />)}
    </div>
    <IsolationFixture />
  </main>;
}
