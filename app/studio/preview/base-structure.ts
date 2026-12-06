import { scopeAttribute } from "../style/css.ts";
import { id } from "../style/validation.ts";

// Reviewed functional defaults for the live Base UI specimens and their standalone examples.
const rules = {
  switches: "display: grid; gap: 12px;",
  row: "display: flex; align-items: center; gap: 8px;",
  track: "display: flex; align-items: center; justify-content: flex-start; border: 0; padding: 3px; flex: none;",
  thumb: "display: block; flex: none; pointer-events: none;",
  accordion: "display: grid;",
  trigger: "display: block; border: 0;",
  backdrop: "position: fixed; inset: 0; z-index: 40;",
  viewport: "position: fixed; inset: 0; z-index: 41; display: grid; place-items: center; padding: 16px; overflow: auto; pointer-events: none;",
  popup: "display: grid; gap: 12px; border: 1px solid transparent; box-sizing: border-box; width: min(100%, 28rem); pointer-events: auto;",
  note: "border: 1px solid; padding: 4px 8px; min-width: 0;",
  radioGroup: "display: grid;",
  radio: "display: grid; place-items: center; flex: none;",
  portal: "position: relative;",
} as const;

export type BaseStructure = keyof typeof rules;
const className = (key: BaseStructure) => `bui-structure-${key}`;

export function baseStructureAttributes(key: BaseStructure, scope: string) {
  if (!Object.hasOwn(rules, key)) throw new Error("Unknown Base UI structural target");
  return { className: className(key), [scopeAttribute]: id(scope, "scope.id") };
}

export function emitBaseStructure(keys: readonly BaseStructure[], scope: string) {
  const guard = `[${scopeAttribute}="${id(scope, "scope.id")}"]`;
  const result: string[] = [];
  for (const key of new Set(keys)) {
    if (!Object.hasOwn(rules, key)) throw new Error("Unknown Base UI structural target");
    const selector = `.${className(key)}`;
    result.push(`${selector}:where(${guard}) { ${rules[key]} }`);
    if (key === "track") result.push(`${selector}:where(${guard}[data-checked]) { justify-content: flex-end; }`);
    if (key === "track" || key === "trigger" || key === "radio") result.push(`${selector}:where(${guard}:focus-visible) { outline-style: solid; }`);
  }
  return result.length ? `${result.join("\n")}\n` : "";
}

export const baseStructure = Object.freeze({
  switch: ["switches", "row", "track", "thumb"],
  accordion: ["accordion", "trigger"],
  dialog: ["trigger", "backdrop", "viewport", "popup", "note", "portal"],
  radio: ["row", "radioGroup", "radio"],
} as const satisfies Record<string, readonly BaseStructure[]>);
