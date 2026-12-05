import { type FoundationMode } from "../foundation/resolve.ts";
import { type StyleField, type StyleValue, readStyleValue } from "./fields.ts";
import { assertNativeMetadata, findNativeComponent, getStyleCapabilities, isStyleField, type NativeMetadata } from "./metadata.ts";
import { compare, fail, freeze, id, list, oneOf, record, unique } from "./validation.ts";

export const styleOverrideFormat = "bambiui.style-overrides";
export const styleModes = Object.freeze(["light", "dark"] as const satisfies readonly FoundationMode[]);
export type StyleTarget<F extends StyleField = StyleField> = Readonly<{
  library: string;
  component: string;
  part: string;
  state: string;
  mode: "all" | FoundationMode;
  field: F;
}>;
export type StyleOverride = { [F in StyleField]: Readonly<{ target: StyleTarget<F>; value: StyleValue<F> }> }[StyleField];
export type StyleOverrideDocument = Readonly<{ format: typeof styleOverrideFormat; version: 1; overrides: readonly StyleOverride[] }>;

export function createStyleOverrides(): StyleOverrideDocument {
  return { format: styleOverrideFormat, version: 1, overrides: [] };
}

export const targetKey = ({ library, component, part, state, mode, field }: StyleTarget) =>
  `${library}/${component}/${part}/${state}/${mode}/${field}`;

function readTarget(metadata: NativeMetadata, input: unknown, path: string): StyleTarget {
  const value = record(input, path, ["library", "component", "part", "state", "mode", "field"]);
  const library = id(value.library, `${path}.library`);
  const component = id(value.component, `${path}.component`);
  const part = id(value.part, `${path}.part`);
  const state = id(value.state, `${path}.state`);
  const mode = oneOf(value.mode, ["all", ...styleModes], `${path}.mode`);
  const field = value.field;
  if (!isStyleField(field)) fail(`${path}.field`, "unsupported style field");
  const fields = getStyleCapabilities(findNativeComponent(metadata, library, component), part, state);
  if (!Object.hasOwn(fields, field)) fail(`${path}.field`, "field is not eligible for this part/state");
  return { library, component, part, state, mode, field };
}

function readOverride(metadata: NativeMetadata, input: unknown, path: string): StyleOverride {
  const entry = record(input, path, ["target", "value"]);
  const target = readTarget(metadata, entry.target, `${path}.target`);
  // The validator ties the value discriminator/reference to the target's field.
  return { target, value: readStyleValue(target.field, entry.value, `${path}.value`) } as StyleOverride;
}

export function validateStyleOverrides(metadata: NativeMetadata, input: unknown): StyleOverrideDocument {
  assertNativeMetadata(metadata);
  const value = record(input, "styles", ["format", "version", "overrides"]);
  if (value.format !== styleOverrideFormat) fail("styles.format", `expected ${styleOverrideFormat}`);
  if (value.version !== 1) fail("styles.version", "unsupported style override version; expected 1");
  const overrides = list(value.overrides, "styles.overrides", 16_384, (item, path) => readOverride(metadata, item, path));
  unique(overrides, entry => targetKey(entry.target), "styles.overrides");
  overrides.sort((a, b) => compare(targetKey(a.target), targetKey(b.target)));
  return freeze({ format: styleOverrideFormat, version: 1, overrides });
}

export function setStyleOverride(metadata: NativeMetadata, document: StyleOverrideDocument, entry: StyleOverride): StyleOverrideDocument {
  const snapshot = validateStyleOverrides(metadata, document);
  const next = readOverride(metadata, entry, "override");
  const key = targetKey(next.target);
  return validateStyleOverrides(metadata, { ...snapshot, overrides: [...snapshot.overrides.filter(old => targetKey(old.target) !== key), next] });
}

/** Remove exactly one entry, whether or not it exists. Nothing else is reset. */
export function resetStyleOverride(metadata: NativeMetadata, document: StyleOverrideDocument, target: StyleTarget): StyleOverrideDocument {
  const snapshot = validateStyleOverrides(metadata, document);
  const key = targetKey(readTarget(metadata, target, "reset.target"));
  return freeze({ ...snapshot, overrides: snapshot.overrides.filter(old => targetKey(old.target) !== key) });
}
