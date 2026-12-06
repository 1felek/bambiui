import { parseNumericDraft } from "../editor/numeric-values.ts";
import { readStyleValue, styleFields, styleFieldNames, type StyleField } from "../style/fields.ts";
import { getStyleCapabilities, type NativeComponent, type NativePart, type StateCondition } from "../style/metadata.ts";
import { targetKey, type StyleOverride, type StyleTarget } from "../style/overrides.ts";

type AnatomyRow = { part: NativePart; name: string; depth: number; states: { id: string; when: readonly StateCondition[]; fields: StyleField[] }[] };

export function anatomyRows(component: NativeComponent): AnatomyRow[] {
  const rows: AnatomyRow[] = [];
  function visit(parent: string | null, depth: number) {
    for (const part of component.parts.filter(item => item.parent === parent)) {
      const nativeImport = component.imports?.find(item => item.id === part.importId) ?? component.import;
      const name = part.export ? `${nativeImport.name}.${part.export}` : nativeImport.name;
      const states = [{ id: "base", when: [] }, ...part.states].map(({ id, when }) => {
        const capabilities = part.attach === "className" ? getStyleCapabilities(component, part.id, id) : {};
        return { id, when, fields: styleFieldNames.filter(field => Object.hasOwn(capabilities, field)) };
      });
      rows.push({ part, name, depth, states });
      visit(part.id, depth + 1);
    }
  }
  visit(null, 0);
  return rows;
}

export const stateLabel = (id: string) => id === "base" ? "Base" : id;
export const modeLabel = { light: "Light", dark: "Dark", all: "All modes" } as const;
export const sourceLabel = { default: "Metadata default", "shared-override": "All-mode override", "mode-override": "Mode-specific override" } as const;
export const indexOverrides = (overrides: readonly StyleOverride[]) => new Map(overrides.map(entry => [targetKey(entry.target), entry]));

type Draft = { kind: "literal" | "token"; literal: string; token: string; unit: string };

export function draftFor(entry?: StyleOverride): Draft {
  const value = entry?.value;
  return {
    kind: value?.kind ?? "literal",
    literal: value?.kind === "literal" ? String(value.value) : "",
    token: value?.kind === "token" ? value.ref : "",
    unit: value?.kind === "literal" && "unit" in value ? value.unit : "px",
  };
}

export function authoredOverride(target: StyleTarget, draft: Draft): StyleOverride {
  const { field } = target;
  const spec = styleFields[field];
  const numeric = spec.kind === "length" || spec.kind === "number";
  const value = draft.kind === "token" ? { kind: "token", ref: draft.token } : {
    kind: "literal",
    value: numeric ? parseNumericDraft(draft.literal, { min: -Infinity, max: Infinity }) : draft.literal.trim(),
    ...(spec.kind === "length" ? { unit: draft.unit } : {}),
  };
  // The field registry checks the value against the same field on the target.
  return { target, value: readStyleValue(field, value, "Value") } as StyleOverride;
}
