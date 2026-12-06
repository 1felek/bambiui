import { type FieldCapabilities, type StyleField, readStyleValue, styleFieldNames } from "./fields.ts";
import { compare, fail, freeze, id, identifier, list, match, oneOf, record, text, unique } from "./validation.ts";

export type StateCondition = Readonly<
  | { kind: "attribute"; name: string; equals?: string }
  | { kind: "pseudo"; name: "hover" | "active" | "focus-visible" | "disabled" | "checked" }
>;
export type NativeState = Readonly<{ id: string; when: readonly StateCondition[]; fields: FieldCapabilities }>;
export type NativePart = Readonly<{
  id: string;
  /** Exported part name, or null for a single-component import. */
  export: string | null;
  /** When omitted, use the component's primary import. */
  importId?: string;
  parent: string | null;
  render: "element" | "context" | "portal";
  attach: "className" | "none";
  fields: FieldCapabilities;
  /** Lowest to highest precedence; `base` is implicit. */
  states: readonly NativeState[];
}>;
export type NativeProp = Readonly<{ part: string; name: string } & (
  | { kind: "boolean"; control?: { readonly label: string; readonly default: boolean } }
  | { kind: "string"; control?: { readonly label: string; readonly default: string } }
  | { kind: "enum"; choices: readonly string[]; control?: { readonly label: string; readonly default: string } }
)>;
export type NativeVariable = Readonly<{ part: string; name: string; purpose: string }>;
export type NativeProvenance = Readonly<{ docs: string; types: readonly string[] }>;
type NativeImport = Readonly<{ from: string; name: string }>;
export type NativeComponent = Readonly<{
  id: string;
  name: string;
  category: string;
  import: NativeImport;
  imports?: readonly (NativeImport & Readonly<{ id: string }>)[];
  parts: readonly NativePart[];
  props: readonly NativeProp[];
  cssVariables: readonly NativeVariable[];
  portal: Readonly<{ part: string; containerProp: string }> | null;
  binding: string;
  structural: readonly string[];
  example: string;
  unsupported: readonly string[];
  evidence: NativeProvenance;
}>;
export type NativeLibrary = Readonly<{
  id: string;
  package: string;
  version: string;
  components: readonly NativeComponent[];
}>;
export const nativeMetadataFormat = "bambiui.native-metadata";
export type NativeMetadataDocument = Readonly<{ format: typeof nativeMetadataFormat; version: 1; libraries: readonly NativeLibrary[] }>;
declare const validated: unique symbol;
export type NativeMetadata = NativeMetadataDocument & { readonly [validated]: true };
const validatedSnapshots = new WeakSet<NativeMetadataDocument>();

const packageName = /^(?:@[a-z][a-z0-9-]*\/)?[a-z][a-z0-9-]*$/;
const modulePath = /^(?:@[a-z][a-z0-9-]*\/)?[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*$/;
const ps = ["hover", "active", "focus-visible", "disabled", "checked"] as const;
const ownAttribute = /^(?:data-(?!bui-)|aria-)[a-z][a-z0-9-]*$/;
const safeValue = /^[A-Za-z0-9_-]{1,64}$/;
const supportPath = /^(?:@[a-z0-9-]+\/)?[a-zA-Z0-9-]+(?:\/[a-zA-Z0-9_-]+)+\.d\.[cm]?ts$/;
const docsLink = /^https:\/\/[a-z0-9][a-z0-9.-]*\/[a-zA-Z0-9/._#-]+$/;

function fieldCapabilities(input: unknown, path: string, focus: boolean): FieldCapabilities {
  const entries = record(input, path, styleFieldNames);
  const pairs = styleFieldNames.filter(field => Object.hasOwn(entries, field)).map(field => {
    if (field.startsWith("outline-") && !focus) fail(`${path}.${field}`, "outline fields require a focus-visible state");
    return [field, entries[field] === null ? null : readStyleValue(field, entries[field], `${path}.${field}`)] as const;
  });
  return Object.fromEntries(pairs);
}

function condition(input: unknown, path: string): StateCondition {
  const value = record(input, path, ["kind", "name", "equals"]);
  if (value.kind === "pseudo") {
    if (Object.hasOwn(value, "equals")) fail(path, "pseudo-classes cannot take an argument");
    return { kind: "pseudo", name: oneOf(value.name, ps, `${path}.name`) };
  }
  if (value.kind !== "attribute") fail(`${path}.kind`, "unknown selector condition");
  const name = match(value.name, ownAttribute, `${path}.name`);
  return Object.hasOwn(value, "equals") ? { kind: "attribute", name, equals: match(value.equals, safeValue, `${path}.equals`) } : { kind: "attribute", name };
}

const conditionKey = (entry: StateCondition) => `${entry.kind}:${entry.name}`;
function readState(input: unknown, path: string): NativeState {
  const value = record(input, path, ["id", "when", "fields"]);
  const stateId = id(value.id, `${path}.id`);
  if (stateId === "base") fail(`${path}.id`, "base is reserved");
  const when = list(value.when, `${path}.when`, 4, condition).sort((a, b) => compare(conditionKey(a), conditionKey(b)));
  if (!when.length) fail(`${path}.when`, "a native state requires a condition");
  unique(when, conditionKey, `${path}.when`);
  const fields = fieldCapabilities(value.fields, `${path}.fields`, when.some(c => c.kind === "pseudo" && c.name === "focus-visible"));
  return { id: stateId, when, fields };
}

function readPart(input: unknown, path: string): NativePart {
  const value = record(input, path, ["id", "export", "importId", "parent", "render", "attach", "fields", "states"]);
  const render = oneOf(value.render, ["element", "context", "portal"], `${path}.render`);
  const attach = oneOf(value.attach, ["className", "none"], `${path}.attach`);
  if (render !== "element" && attach !== "none") fail(`${path}.attach`, "context and portal parts are not editable elements");
  const fields = fieldCapabilities(value.fields, `${path}.fields`, false);
  const states = list(value.states, `${path}.states`, 32, readState);
  unique(states, state => state.id, `${path}.states`);
  unique(states, state => JSON.stringify(state.when), `${path}.states (selectors)`);
  if (attach === "none" && (Object.keys(fields).length || states.some(s => Object.keys(s.fields).length))) {
    fail(path, "editable fields require a className target");
  }
  return {
    id: id(value.id, `${path}.id`), export: value.export === null ? null : identifier(value.export, `${path}.export`),
    ...(Object.hasOwn(value, "importId") ? { importId: id(value.importId, `${path}.importId`) } : {}),
    parent: value.parent === null ? null : id(value.parent, `${path}.parent`), render, attach, fields, states,
  };
}

export function readNativeControlValue(prop: NativeProp, value: unknown, path: string): boolean | string {
  if (prop.kind === "boolean") return oneOf(value, [true, false], path);
  if (prop.kind === "enum") return oneOf(value, prop.choices, path);
  return match(value, safeValue, path);
}

function readProp(input: unknown, path: string): NativeProp {
  const value = record(input, path, ["part", "name", "kind", "choices", "control"]);
  const part = id(value.part, `${path}.part`);
  const name = identifier(value.name, `${path}.name`);
  if (["className", "style", "children", "render", "asChild", "ref", "dangerouslySetInnerHTML"].includes(name) || name.startsWith("on")) {
    fail(`${path}.name`, "composition-owned prop");
  }
  const kind = oneOf(value.kind, ["boolean", "string", "enum"], `${path}.kind`);
  const control = Object.hasOwn(value, "control") ? record(value.control, `${path}.control`, ["label", "default"]) : undefined;
  const label = control && text(control.label, `${path}.control.label`);
  const defaultPath = `${path}.control.default`;
  if (kind === "enum") {
    const choices = list(value.choices, `${path}.choices`, 32, (choice, itemPath) => match(choice, safeValue, itemPath));
    if (!choices.length) fail(`${path}.choices`, "expected at least one choice");
    unique(choices, c => c, `${path}.choices`);
    return { part, name, kind, choices, ...(label && { control: { label, default: oneOf(control!.default, choices, defaultPath) } }) };
  }
  if (Object.hasOwn(value, "choices")) fail(`${path}.choices`, "only enum props take choices");
  if (kind === "boolean") return { part, name, kind, ...(label && { control: { label, default: oneOf(control!.default, [true, false], defaultPath) } }) };
  return { part, name, kind, ...(label && { control: { label, default: match(control!.default, safeValue, defaultPath) } }) };
}

function readVariable(input: unknown, path: string): NativeVariable {
  const value = record(input, path, ["part", "name", "purpose"]);
  return { part: id(value.part, `${path}.part`), name: match(value.name, /^--[a-z][a-z0-9-]*$/, `${path}.name`), purpose: text(value.purpose, `${path}.purpose`) };
}

function readImport(value: Record<string, unknown>, path: string, pkg: string): NativeImport {
  const from = match(value.from, modulePath, `${path}.from`);
  if (from !== pkg && !from.startsWith(`${pkg}/`)) fail(`${path}.from`, "expected the pinned package or its subpath");
  return { from, name: identifier(value.name, `${path}.name`) };
}

function readComponent(input: unknown, path: string, pkg: string): NativeComponent {
  const value = record(input, path, ["id", "name", "category", "import", "imports", "parts", "props", "cssVariables", "portal", "binding", "structural", "example", "unsupported", "evidence"]);
  const nativeImport = readImport(record(value.import, `${path}.import`, ["from", "name"]), `${path}.import`, pkg);
  const imports = Object.hasOwn(value, "imports")
    ? list(value.imports, `${path}.imports`, 8, (input, itemPath) => {
      const entry = record(input, itemPath, ["id", "from", "name"]);
      return { id: id(entry.id, `${itemPath}.id`), ...readImport(entry, itemPath, pkg) };
    }).sort((a, b) => compare(a.id, b.id)) : [];
  unique(imports, entry => entry.id, `${path}.imports`);
  unique([nativeImport, ...imports], entry => `${entry.from}:${entry.name}`, `${path}.imports`);
  const parts = list(value.parts, `${path}.parts`, 64, readPart).sort((a, b) => compare(a.id, b.id));
  if (!parts.length) fail(`${path}.parts`, "expected at least one native part");
  unique(parts, part => part.id, `${path}.parts`);
  unique(parts, part => `${part.importId ?? ""}:${part.export ?? "(direct)"}`, `${path}.parts (exports)`);
  if (parts.some(part => part.importId !== undefined && !imports.some(entry => entry.id === part.importId))) fail(`${path}.parts`, "unknown companion import");
  for (const importId of [undefined, ...imports.map(entry => entry.id)]) {
    const importedParts = parts.filter(part => part.importId === importId);
    if (!importedParts.length) fail(`${path}.imports`, "each import must supply a native part");
    if (importedParts.length > 1 && importedParts.some(part => part.export === null)) fail(`${path}.parts`, "a direct import supplies exactly one part");
  }
  const byId = new Map(parts.map(part => [part.id, part]));
  for (const part of parts) {
    const ancestors = new Set([part.id]);
    let parent = part.parent;
    while (parent !== null) {
      const entry = byId.get(parent);
      if (!entry) fail(`${path}.parts.${part.id}.parent`, "unknown parent");
      if (ancestors.has(parent)) fail(`${path}.parts.${part.id}.parent`, "cyclic anatomy");
      ancestors.add(parent);
      parent = entry.parent;
    }
  }
  if (parts.filter(part => part.parent === null).length !== 1) fail(`${path}.parts`, "expected a single anatomy root");
  const props = list(value.props, `${path}.props`, 128, readProp).sort((a, b) => compare(`${a.part}.${a.name}`, `${b.part}.${b.name}`));
  const cssVariables = list(value.cssVariables, `${path}.cssVariables`, 128, readVariable).sort((a, b) => compare(`${a.part}.${a.name}`, `${b.part}.${b.name}`));
  for (const [key, entries] of [["props", props], ["cssVariables", cssVariables]] as const) {
    unique<NativeProp | NativeVariable>(entries, item => `${item.part}.${item.name}`, `${path}.${key}`);
    if (entries.some(item => !byId.has(item.part))) fail(`${path}.${key}`, "unknown part");
  }
  const portalParts = parts.filter(part => part.render === "portal");
  let portal: NativeComponent["portal"] = null;
  if (value.portal !== null) {
    const policy = record(value.portal, `${path}.portal`, ["part", "containerProp"]);
    const part = id(policy.part, `${path}.portal.part`);
    if (portalParts.length !== 1 || portalParts[0].id !== part) fail(`${path}.portal`, "expected the single native portal part");
    if (!parts.some(node => node.parent === part)) fail(`${path}.portal`, "portal must own a native subtree");
    const containerProp = identifier(policy.containerProp, `${path}.portal.containerProp`);
    if (props.some(prop => prop.part === part && prop.name === containerProp)) fail(`${path}.portal`, "container is binding-owned, not a preview control");
    portal = { part, containerProp };
  } else if (portalParts.length) fail(`${path}.portal`, "portal part needs an explicit scoped container policy");
  const evidence = record(value.evidence, `${path}.evidence`, ["docs", "types"]);
  const types = list(evidence.types, `${path}.evidence.types`, 32, (item, itemPath) => match(item, supportPath, itemPath)).sort(compare);
  if (!types.length) fail(`${path}.evidence.types`, "at least one installed declaration is required");
  unique(types, item => item, `${path}.evidence.types`);
  return {
    id: id(value.id, `${path}.id`), name: text(value.name, `${path}.name`), category: id(value.category, `${path}.category`),
    import: nativeImport, ...(imports.length ? { imports } : {}), parts, props, cssVariables, portal,
    binding: id(value.binding, `${path}.binding`), structural: list(value.structural, `${path}.structural`, 32, text),
    example: text(value.example, `${path}.example`), unsupported: list(value.unsupported, `${path}.unsupported`, 32, text),
    evidence: { docs: match(evidence.docs, docsLink, `${path}.evidence.docs`), types },
  };
}

function readLibrary(input: unknown, path: string): NativeLibrary {
  const value = record(input, path, ["id", "package", "version", "components"]);
  const pkg = match(value.package, packageName, `${path}.package`);
  const components = list(value.components, `${path}.components`, 256, (item, itemPath) => readComponent(item, itemPath, pkg)).sort((a, b) => compare(a.id, b.id));
  unique(components, component => component.id, `${path}.components`);
  unique(components, component => component.binding, `${path}.bindings`);
  return { id: id(value.id, `${path}.id`), package: pkg, version: match(value.version, /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/, `${path}.version`), components };
}

/** Validate shape and invariants, not whether a native library actually documents a capability. */
export function validateNativeMetadata(input: unknown): NativeMetadata {
  const value = record(input, "metadata", ["format", "version", "libraries"]);
  if (value.format !== nativeMetadataFormat) fail("metadata.format", `expected ${nativeMetadataFormat}`);
  if (value.version !== 1) fail("metadata.version", "unsupported metadata version; expected 1");
  const libraries = list(value.libraries, "metadata.libraries", 16, readLibrary).sort((a, b) => compare(a.id, b.id));
  unique(libraries, library => library.id, "metadata.libraries");
  unique(libraries, library => library.package, "metadata.packages");
  const snapshot = freeze<NativeMetadataDocument>({ format: nativeMetadataFormat, version: 1, libraries });
  validatedSnapshots.add(snapshot);
  return snapshot as NativeMetadata;
}

export function assertNativeMetadata(metadata: NativeMetadata): void {
  if (!validatedSnapshots.has(metadata)) fail("metadata", "expected a validated metadata snapshot");
}

export function findNativeComponent(metadata: NativeMetadata, libraryId: string, componentId: string): NativeComponent {
  assertNativeMetadata(metadata);
  const component = metadata.libraries.find(library => library.id === libraryId)?.components.find(item => item.id === componentId);
  if (!component) fail("target", "unknown native library or component");
  return component;
}

export function getStyleCapabilities(component: NativeComponent, partId: string, stateId: string): FieldCapabilities {
  const part = component.parts.find(item => item.id === partId);
  if (!part || part.attach !== "className") fail("target.part", "not an editable class target");
  if (stateId === "base") return part.fields;
  const state = part.states.find(item => item.id === stateId);
  if (!state) fail("target.state", "unknown native state for part");
  return state.fields;
}

export function isStyleField(field: unknown): field is StyleField {
  return typeof field === "string" && (styleFieldNames as readonly string[]).includes(field);
}
