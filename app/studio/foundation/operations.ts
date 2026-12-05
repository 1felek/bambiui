import { colorTokenKeys, type ColorTokenKey, type PaletteMode } from "./color-engine.ts";
import { colorModes, createFoundation, FoundationValidationError, sharedDomains, validateFoundation, type FoundationDocument, type FoundationDomain, type SharedDomain } from "./schema.ts";

type SharedValueChange = {
  [D in SharedDomain]: {
    [K in keyof FoundationDocument[D]]:
      | { kind: "set-value"; domain: D; token: K; value: FoundationDocument[D][K] }
      | { kind: "reset-token"; domain: D; token: K }
  }[keyof FoundationDocument[D]]
}[SharedDomain];

type ModeToken = { mode: PaletteMode; token: ColorTokenKey };
export type FoundationChange = SharedValueChange
  | { kind: "set-color-source"; value: string }
  | ({ kind: "set-color-override"; value: string } & ModeToken)
  | ({ kind: "remove-color-override" } & ModeToken)
  | ({ kind: "reset-token"; domain: "color" } & (ModeToken | { token: "source" }))
  | { kind: "reset-domain"; domain: FoundationDomain }
  | { kind: "reset-document" };

function editOverride(foundation: FoundationDocument, { mode, token }: ModeToken, change: { value: string } | null) {
  if (!colorModes.includes(mode)) throw new FoundationValidationError("change.mode", "expected light or dark");
  if (!colorTokenKeys.includes(token)) throw new FoundationValidationError("change.token", "unknown semantic color token");
  const overrides = { ...foundation.color.overrides[mode] };
  if (change) overrides[token] = change.value;
  else delete overrides[token];
  return { ...foundation, color: { ...foundation.color, overrides: { ...foundation.color.overrides, [mode]: overrides } } };
}

function editShared(foundation: FoundationDocument, change: SharedValueChange) {
  const { domain, token } = change;
  if (!sharedDomains.includes(domain)) throw new FoundationValidationError("change.domain", "unknown shared domain");
  const defaults = createFoundation()[domain];
  const field = Object.getOwnPropertyDescriptor(defaults, token);
  if (!field) throw new FoundationValidationError("change.token", "unknown shared token");
  return { ...foundation, [domain]: { ...foundation[domain], [token]: change.kind === "set-value" ? change.value : field.value } };
}

/** Apply a typed edit to an authored snapshot; reject invalid values instead of clamping them. */
export function editFoundation(input: FoundationDocument, change: FoundationChange): FoundationDocument {
  if (typeof change !== "object" || change === null) throw new FoundationValidationError("change", "expected a foundation edit");
  const foundation = validateFoundation(input);
  switch (change.kind) {
    case "set-value":
      return validateFoundation(editShared(foundation, change));
    case "set-color-source":
      return validateFoundation({ ...foundation, color: { ...foundation.color, source: change.value } });
    case "set-color-override":
      return validateFoundation(editOverride(foundation, change, change));
    case "remove-color-override":
      return validateFoundation(editOverride(foundation, change, null));
    case "reset-token":
      if (change.domain !== "color") return validateFoundation(editShared(foundation, change));
      if (change.token === "source") {
        return validateFoundation({ ...foundation, color: { ...foundation.color, source: createFoundation().color.source } });
      }
      return validateFoundation(editOverride(foundation, change, null));
    case "reset-domain":
      if (change.domain !== "color" && !sharedDomains.includes(change.domain)) {
        throw new FoundationValidationError("change.domain", "unknown foundation domain");
      }
      return validateFoundation({ ...foundation, [change.domain]: createFoundation()[change.domain] });
    case "reset-document":
      return createFoundation();
    default:
      throw new FoundationValidationError("change.kind", "unknown foundation edit");
  }
}
