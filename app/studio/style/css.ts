import { type FoundationMode } from "../foundation/resolve.ts";
import { type StateCondition } from "./metadata.ts";
import { styleModes } from "./overrides.ts";
import { type StyleEngine } from "./resolve.ts";
import { fail, id, oneOf } from "./validation.ts";

export const scopeAttribute = "data-bui-scope";
export const modeAttribute = "data-bui-mode";

type Selection = Readonly<{ library: string; component: string; scope: string }>;

// Separators cannot occur in validated IDs. The mapping is injective across all three IDs.
const partClass = (library: string, component: string, part: string) => `bui-${library}_${component}_${part}`;

function selection(input: Selection) {
  return { library: id(input.library, "scope.library"), component: id(input.component, "scope.component"), scope: id(input.scope, "scope.id") };
}

function stateSuffix(conditions: readonly StateCondition[]): string {
  return conditions.map(condition => condition.kind === "pseudo" ? `:${condition.name}` :
    condition.equals === undefined ? `[${condition.name}]` : `[${condition.name}="${condition.equals}"]`).join("");
}

/** Apply to the actual native class target, not an enclosing wrapper or a portal control part. */
export function nativePartAttributes(engine: StyleEngine, input: Selection, part: string, mode: FoundationMode) {
  const { library, component, scope } = selection(input);
  oneOf(mode, styleModes, "mode");
  if (!engine.component(library, component).parts.some(item => item.id === part && item.attach === "className")) fail("target.part", "not an editable class target");
  return Object.freeze({ className: partClass(library, component, part), [scopeAttribute]: scope, [modeAttribute]: mode });
}

/** The same rules and declaration values are consumed by preview and export. */
export function emitScopedCss(engine: StyleEngine, input: Selection): string {
  const { library, component, scope } = selection(input);
  const output: string[] = [];
  for (const mode of styleModes) {
    const guard = `[${scopeAttribute}="${scope}"][${modeAttribute}="${mode}"]`;
    for (const { part, when, declarations } of engine.resolveComponent(library, component, mode)) {
      if (!declarations.length) continue;
      const selector = `.${partClass(library, component, part)}:where(${guard}${stateSuffix(when)})`;
      const body = declarations.map(({ field, cssValue }) => `  ${field}: ${cssValue};`).join("\n");
      output.push(`${selector} {\n${body}\n}`);
    }
  }
  return output.length ? `${output.join("\n")}\n` : "";
}
