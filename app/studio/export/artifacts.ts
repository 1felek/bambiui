import { foundationTokenReferences, resolveFoundation, tokenToCss, type FoundationResolver } from "../foundation/resolve.ts";
import type { FoundationDocument } from "../foundation/schema.ts";
import { serializeFoundation } from "../foundation/serialization.ts";
import { resolveNativePreview, type NativeBindingRegistry, type NativeDelivery } from "../preview/binding.ts";
import { emitScopedCss, modeAttribute, nativePartAttributes, scopeAttribute } from "../style/css.ts";
import type { NativeComponent, NativeMetadata } from "../style/metadata.ts";
import { styleModes, type StyleOverrideDocument } from "../style/overrides.ts";
import { createStyleEngine } from "../style/resolve.ts";

export type Artifact = Readonly<{ filename: string; mime: string; text: string }>;
const artifact = (filename: string, mime: string, text: string): Artifact => ({ filename, mime, text });
const variable = (reference: string) => "--bui-" + reference.replaceAll(".", "-").replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
const references = [...foundationTokenReferences].sort();

export function emitFoundationCss(foundation: FoundationResolver) {
  return styleModes.map(mode => {
    const selector = `${mode === "light" ? ":root, " : ""}[${modeAttribute}="${mode}"]`;
    const declarations = references.map(ref => `  ${variable(ref)}: ${tokenToCss(foundation.get(ref, mode))};`).join("\n");
    return `${selector} {\n${declarations}\n}\n`;
  }).join("\n");
}

export function foundationArtifacts(foundation: FoundationDocument) {
  return {
    css: artifact("bambiui-foundations.css", "text/css", emitFoundationCss(resolveFoundation(foundation))),
    json: artifact("bambiui-foundation.json", "application/json", serializeFoundation(foundation)),
  };
}

function nativeExample(component: NativeComponent, delivery: NativeDelivery, cssFilename: string, scope: string, parts: Record<string, string>) {
  const imports = [component.import, ...component.imports ?? []];
  if (new Set(imports.map(item => item.name)).size !== imports.length) throw new Error("Native example imports need distinct identifiers");
  const structure = Object.fromEntries(delivery.structuralTargets.map(key => [key, delivery.structuralAttributes(key, scope).className]));
  if (Boolean(component.portal) !== Boolean(delivery.portalTarget) || (delivery.portalTarget && !Object.hasOwn(structure, delivery.portalTarget))) {
    throw new Error("Native example requires a reviewed portal container target");
  }
  return [
    '"use client";',
    ...(component.portal ? ['import { useState } from "react";'] : []),
    ...imports.map(item => `import { ${item.name} } from ${JSON.stringify(item.from)};`),
    `import ${JSON.stringify(`./${cssFilename}`)};`,
    "",
    "// Keep this scope aligned with the accompanying CSS. Use a distinct scope for independently styled copies.",
    `const scope = ${JSON.stringify(scope)};`,
    `const partClasses = ${JSON.stringify(parts, null, 2)} as const;`,
    ...(delivery.structuralTargets.length ? [`const structureClasses = ${JSON.stringify(structure, null, 2)} as const;`,
      `const structure = (target: keyof typeof structureClasses) => ({ className: structureClasses[target], "${scopeAttribute}": scope });`] : []),
    "",
    'export default function NativeExample({ mode = "light" }: { mode?: "light" | "dark" }) {',
    ...(component.portal ? ['  const [portal, setPortal] = useState<HTMLDivElement | null>(null);'] : []),
    `  const part = (target: keyof typeof partClasses${delivery.structuralTargets.length ? ", structural?: keyof typeof structureClasses" : ""}) => ({`,
    `    className: ${delivery.structuralTargets.length ? 'structural ? `${partClasses[target]} ${structureClasses[structural]}` : ' : ""}partClasses[target],`,
    `    "${scopeAttribute}": scope, "${modeAttribute}": mode,`,
    "  });",
    "  return (",
    `    <div ${scopeAttribute}={scope} ${modeAttribute}={mode} style={{ colorScheme: mode }}>`,
    ...delivery.body.split("\n").map(line => `      ${line}`),
    ...(delivery.portalTarget ? [`      <div {...structure(${JSON.stringify(delivery.portalTarget)})} ${modeAttribute}={mode} ref={setPortal} />`] : []),
    "    </div>",
    "  );",
    "}",
    "",
  ].join("\n");
}

export function componentArtifacts({ metadata, registry, library, component, foundation, overrides, scope = "bambiui-example" }: {
  metadata: NativeMetadata;
  registry: NativeBindingRegistry;
  library: string;
  component: string;
  foundation: FoundationDocument;
  overrides: StyleOverrideDocument;
  scope?: string;
}) {
  const preview = resolveNativePreview(metadata, registry, library, component);
  if (preview.status !== "ready" || !preview.binding.delivery) return null;
  const engine = createStyleEngine(metadata, overrides, resolveFoundation(foundation));
  const selection = { library, component, scope };
  const editable = emitScopedCss(engine, selection);
  const delivery = preview.binding.delivery;
  const parts = Object.fromEntries(preview.binding.parts.toSorted().map(part => [part, nativePartAttributes(engine, selection, part, "light").className]));
  const basename = `${library}-${component}`;
  const css = artifact(`${basename}.css`, "text/css", `${delivery.structuralCss(scope)}${editable}`);
  const tsx = artifact(`${basename}.tsx`, "text/plain", nativeExample(preview.component, delivery, css.filename, scope, parts));
  return { css, tsx };
}
