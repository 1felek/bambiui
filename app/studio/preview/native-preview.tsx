"use client";

import { type ReactNode, useId, useMemo, useState } from "react";
import { resolveFoundation, type FoundationMode } from "../foundation/resolve";
import type { FoundationDocument } from "../foundation/schema";
import { emitScopedCss, nativePartAttributes } from "../style/css";
import type { NativeMetadata } from "../style/metadata";
import type { StyleOverrideDocument } from "../style/overrides";
import { createStyleEngine } from "../style/resolve";
import { nativePreviewScope, resolveNativePreview, type NativeBindingRegistry } from "./binding";
import styles from "./preview.module.css";

export function NativePreview({ metadata, registry, library, component, foundation, overrides, mode, children }: Readonly<{
  metadata: NativeMetadata;
  registry: NativeBindingRegistry;
  library: string;
  component: string;
  foundation: FoundationDocument;
  overrides: StyleOverrideDocument;
  mode: FoundationMode;
  children?: ReactNode;
}>) {
  const scope = nativePreviewScope(useId());
  const preview = resolveNativePreview(metadata, registry, library, component);
  if (preview.status !== "ready") return <p role="status">{preview.reason}</p>;
  return <BoundPreview key={`${library}/${component}`} {...{ metadata, library, component, scope, foundation, overrides, mode }} preview={preview}>
    {children}
  </BoundPreview>;
}

function BoundPreview({ metadata, library, component, scope, foundation, overrides, mode, preview, children }: Readonly<{
  metadata: NativeMetadata;
  library: string;
  component: string;
  scope: string;
  foundation: FoundationDocument;
  overrides: StyleOverrideDocument;
  mode: FoundationMode;
  preview: Extract<ReturnType<typeof resolveNativePreview>, { status: "ready" }>;
  children?: ReactNode;
}>) {
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const engine = useMemo(() => createStyleEngine(metadata, overrides, resolveFoundation(foundation)), [metadata, overrides, foundation]);
  const target = useMemo(() => ({ library, component, scope }), [library, component, scope]);
  const css = useMemo(() => emitScopedCss(engine, target), [engine, target]);
  const { View } = preview.binding;
  return <div className={styles.instance} data-preview-instance={scope} data-preview-mode={mode}>
    <style>{css}</style>
    <View portal={portal} part={(partId, structuralClass) => {
      const attrs = nativePartAttributes(engine, target, partId, mode);
      return structuralClass ? { ...attrs, className: `${attrs.className} ${structuralClass}` } : attrs;
    }} />
    {children}
    {preview.component.portal && <div className={styles.portal} data-preview-portal={scope} data-preview-mode={mode} ref={setPortal} />}
  </div>;
}
