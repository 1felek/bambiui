"use client";

import { type ReactNode, useId, useMemo, useState } from "react";
import { resolveFoundation, type FoundationMode } from "../foundation/resolve";
import type { FoundationDocument } from "../foundation/schema";
import { emitScopedCss, nativePartAttributes } from "../style/css";
import type { NativeMetadata } from "../style/metadata";
import type { StyleOverrideDocument } from "../style/overrides";
import { createStyleEngine } from "../style/resolve";
import { nativePreviewScope, playgroundControls, resolveNativePreview, resolvePlaygroundConfig, type NativeBindingRegistry } from "./binding";
import styles from "./preview.module.css";

const emptyConfig = new Map<string, boolean | string>();

export function NativePreview({ metadata, registry, library, component, foundation, overrides, mode, children, playground }: Readonly<{
  metadata: NativeMetadata;
  registry: NativeBindingRegistry;
  library: string;
  component: string;
  foundation: FoundationDocument;
  overrides: StyleOverrideDocument;
  mode: FoundationMode;
  children?: ReactNode;
  playground?: Readonly<{ values: ReadonlyMap<string, boolean | string>; revision: number }>;
}>) {
  const scope = nativePreviewScope(useId());
  const preview = resolveNativePreview(metadata, registry, library, component);
  if (preview.status !== "ready") return <p role="status">{preview.reason}</p>;
  return <BoundPreview key={`${library}/${component}`} {...{ metadata, library, component, scope, foundation, overrides, mode, playground }} preview={preview}>
    {children}
  </BoundPreview>;
}

function BoundPreview({ metadata, library, component, scope, foundation, overrides, mode, preview, children, playground }: Readonly<{
  metadata: NativeMetadata;
  library: string;
  component: string;
  scope: string;
  foundation: FoundationDocument;
  overrides: StyleOverrideDocument;
  mode: FoundationMode;
  preview: Extract<ReturnType<typeof resolveNativePreview>, { status: "ready" }>;
  playground?: Parameters<typeof NativePreview>[0]["playground"];
  children?: ReactNode;
}>) {
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const engine = useMemo(() => createStyleEngine(metadata, overrides, resolveFoundation(foundation)), [metadata, overrides, foundation]);
  const target = useMemo(() => ({ library, component, scope }), [library, component, scope]);
  const css = useMemo(() => emitScopedCss(engine, target), [engine, target]);
  const { View, delivery } = preview.binding;
  const structure = (name: string) => {
    if (!delivery) throw new Error("Native binding has no structural delivery");
    return delivery.structuralAttributes(name, scope);
  };
  const configuration = playground ? resolvePlaygroundConfig(playgroundControls(preview.component, preview.binding), playground.values) : emptyConfig;
  return <>
    {delivery && <style data-preview-structure={scope}>{delivery.structuralCss(scope)}</style>}
    <div className={styles.instance} data-preview-instance={scope} data-preview-mode={mode}>
      <style>{css}</style>
      <View key={playground?.revision} configuration={configuration} portal={portal} structure={structure} part={(partId, structuralClass) => {
        const attrs = nativePartAttributes(engine, target, partId, mode);
        return structuralClass ? { ...attrs, className: `${attrs.className} ${structuralClass}` } : attrs;
      }} />
      {children}
      {preview.component.portal && <div {...(delivery?.portalTarget ? structure(delivery.portalTarget) : { className: styles.portal })} data-preview-portal={scope} data-preview-mode={mode} ref={setPortal} />}
    </div>
  </>;
}
