import { type FoundationMode, type FoundationResolver } from "../foundation/resolve.ts";
import { type FieldCapabilities, type StyleField, resolveStyleValue, styleFieldNames } from "./fields.ts";
import { findNativeComponent, type NativeMetadata, type StateCondition } from "./metadata.ts";
import { type StyleOverrideDocument, type StyleTarget, styleModes, targetKey, validateStyleOverrides } from "./overrides.ts";
import { freeze, oneOf } from "./validation.ts";

export type ResolvedDeclaration = Readonly<{ field: StyleField; cssValue: string; source: "default" | "shared-override" | "mode-override" }>;
export type ResolvedStyleRule = Readonly<{ part: string; state: string; when: readonly StateCondition[]; declarations: readonly ResolvedDeclaration[] }>;

/** Shared ordered rules for inspection, preview and export. No DOM or native runtime. */
export function createStyleEngine(metadata: NativeMetadata, document: StyleOverrideDocument, foundation: FoundationResolver) {
  const overrides = new Map(validateStyleOverrides(metadata, document).overrides.map(entry => [targetKey(entry.target), entry.value]));

  return Object.freeze({
    resolveComponent(library: string, componentId: string, mode: FoundationMode): readonly ResolvedStyleRule[] {
      oneOf(mode, styleModes, "mode");
      const component = findNativeComponent(metadata, library, componentId);
      const rules: ResolvedStyleRule[] = [];
      for (const part of component.parts) {
        if (part.attach !== "className") continue;
        const resolveRule = (state: string, when: readonly StateCondition[], fields: FieldCapabilities) => {
          const declarations: ResolvedDeclaration[] = [];
          for (const field of styleFieldNames) {
            if (!Object.hasOwn(fields, field)) continue;
            const target: StyleTarget = { library, component: componentId, part: part.id, state, mode, field };
            const perMode = overrides.get(targetKey(target));
            const shared = overrides.get(targetKey({ ...target, mode: "all" }));
            const value = perMode ?? shared ?? fields[field];
            if (value) declarations.push({ field, cssValue: resolveStyleValue(field, value, mode, foundation), source: perMode ? "mode-override" : shared ? "shared-override" : "default" });
          }
          rules.push({ part: part.id, state, when, declarations });
        };
        resolveRule("base", [], part.fields);
        for (const state of part.states) resolveRule(state.id, state.when, state.fields);
      }
      return freeze(rules);
    },
    component(library: string, component: string) {
      return findNativeComponent(metadata, library, component);
    },
  });
}

export type StyleEngine = ReturnType<typeof createStyleEngine>;
