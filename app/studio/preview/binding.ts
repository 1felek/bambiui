import type { ReactNode } from "react";
import type { nativePartAttributes } from "../style/css.ts";
import { assertNativeMetadata, findNativeComponent, getStyleCapabilities, type NativeMetadata } from "../style/metadata.ts";
import { id } from "../style/validation.ts";

export type NativeBindingProps<Part extends string = string> = Readonly<{
  part: (partId: Part, structuralClass?: string) => ReturnType<typeof nativePartAttributes>;
  portal: HTMLDivElement | null;
}>;

export type NativeBinding = Readonly<{
  library: string;
  binding: string;
  parts: readonly string[];
  portal: boolean;
  // The registry erases each composition's part union after checking it below.
  View: (props: NativeBindingProps) => ReactNode;
}>;

export function nativeBinding<const Part extends string>(
  library: string, binding: string, parts: readonly Part[], portal: boolean,
  View: (props: NativeBindingProps<NoInfer<Part>>) => ReactNode,
): NativeBinding {
  return { library, binding, parts, portal, View };
}

export function createBindingRegistry(entries: readonly NativeBinding[]) {
  const bindings = new Map<string, NativeBinding>();
  for (const entry of entries) {
    const library = id(entry.library, "binding.library");
    const binding = id(entry.binding, "binding.id");
    const key = `${library}/${binding}`;
    if (bindings.has(key)) throw new Error(`Duplicate native binding ${key}`);
    if (typeof entry.View !== "function" || typeof entry.portal !== "boolean" || !Array.isArray(entry.parts)) throw new Error(`Invalid native binding ${key}`);
    const parts = entry.parts.map(part => id(part, "binding.part"));
    if (new Set(parts).size !== parts.length) throw new Error(`Duplicate native part in binding ${key}`);
    bindings.set(key, Object.freeze({ library, binding, parts: Object.freeze(parts), portal: entry.portal, View: entry.View }));
  }
  return Object.freeze({ get: (library: string, binding: string) => bindings.get(`${library}/${binding}`) });
}

export type NativeBindingRegistry = ReturnType<typeof createBindingRegistry>;

export function resolveNativePreview(metadata: NativeMetadata, registry: NativeBindingRegistry, library: string, componentId: string) {
  assertNativeMetadata(metadata);
  if (!metadata.libraries.find(item => item.id === library)?.components.some(item => item.id === componentId)) {
    return { status: "unavailable", reason: "No verified native metadata." } as const;
  }
  const component = findNativeComponent(metadata, library, componentId);
  const binding = registry.get(library, component.binding);
  if (!binding) return { status: "unavailable", reason: "No native specimen binding." } as const;
  const targets = component.parts.filter(part => part.attach === "className");
  if (binding.portal !== Boolean(component.portal) || targets.length !== binding.parts.length || targets.some(target => !binding.parts.includes(target.id))) {
    return { status: "unavailable", reason: "Native binding does not match verified anatomy." } as const;
  }
  return { status: "ready", component, binding } as const;
}

/** Encode a React useId without losing case, separators, or punctuation. */
export function nativePreviewScope(reactId: string): string {
  if (!reactId) throw new Error("Missing React preview identity");
  return id(`pv-${reactId.replace(/[^a-z0-9]/g, char => `-${char.charCodeAt(0).toString(36)}-`)}`, "preview.scope");
}

export function availableNativePreviews(metadata: NativeMetadata, registry: NativeBindingRegistry) {
  assertNativeMetadata(metadata);
  return metadata.libraries.flatMap(library => library.components.flatMap(component => {
    const preview = resolveNativePreview(metadata, registry, library.id, component.id);
    if (preview.status !== "ready") return [];
    return [{ library: library.id, id: component.id, name: component.name, capabilities: component.parts.filter(part => part.attach === "className").reduce((count, part) =>
      count + ["base", ...part.states.map(state => state.id)].reduce((total, state) => total + Object.keys(getStyleCapabilities(component, part.id, state)).length, 0), 0) }];
  }));
}
