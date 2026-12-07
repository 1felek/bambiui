import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { architectureProbeMetadata } from "../../app/studio/catalog/architecture-probes.ts";
import { createFoundation } from "../../app/studio/foundation/schema.ts";
import { resolveFoundation } from "../../app/studio/foundation/resolve.ts";
import { emitScopedCss } from "../../app/studio/style/css.ts";
import { findNativeComponent, getStyleCapabilities, validateNativeMetadata } from "../../app/studio/style/metadata.ts";
import { createStyleOverrides } from "../../app/studio/style/overrides.ts";
import { createStyleEngine } from "../../app/studio/style/resolve.ts";
import { checkPin, extractInstalled, readEvidenceReference, projectRoot } from "./extract.mjs";
import { checkCatalogFiles } from "./generate.mjs";
import { buildCatalog, catalogFiles, coverageStatus, reconcileLibrary } from "./pipeline.mjs";
import { probeEvidence, reviewedInventory } from "./reviewed.mjs";

const installed = extractInstalled();
const build = options => buildCatalog({ installed, ...options });
const catalog = build();
const byLibrary = id => catalog.inventory.libraries.find(lib => lib.id === id);
const generated = new URL("../../app/studio/catalog/generated/", import.meta.url);
const load = name => readFileSync(new URL(name, generated), "utf8");
const base = byLibrary("base-ui");
const radix = byLibrary("radix-primitives");
const family = (lib, id) => lib.entries.find(entry => entry.id === id);
const parts = (entry, part) => entry.discoveredExports.parts.find(item => item.names.includes(part));
const mutateDescriptor = (update) => {
  const descriptors = structuredClone(architectureProbeMetadata);
  update(descriptors.libraries[0].components[0], descriptors);
  return descriptors;
};

test("exact manifest and installed pins are enforced independently", () => {
  assert.deepEqual(installed.map(lib => [lib.package, lib.version]), [["@base-ui/react", "1.8.0"], ["radix-ui", "1.8.2"]]);
  const pin = { package: "radix-ui", version: "1.8.2" };
  const actual = { name: "radix-ui", version: "1.8.2" };
  assert.doesNotThrow(() => checkPin(pin, "1.8.2", actual));
  assert.throws(() => checkPin(pin, "^1.8.2", actual), /expected manifest and installed version/);
  assert.throws(() => checkPin(pin, "1.8.2", { ...actual, version: "1.8.3" }), /installed radix-ui@1.8.3/);
  assert.throws(() => build({ descriptors: mutateDescriptor((_, doc) => { doc.libraries[0].version = "1.8.1"; }) }), /descriptor package\/version mismatch/);
});

test("counts distinguish families, exclusions, companion and internal surfaces", () => {
  const result = lib => [lib.totals.inventoried, lib.totals.eligible, lib.totals.excluded, lib.totals.compoundCompanions, lib.totals.internalAggregateEntries, Object.values(lib.totals.coverage)];
  assert.deepEqual(result(base), [43, 37, 6, 1, 0, [32, 0, 5, 0]]);
  assert.deepEqual(result(radix), [35, 28, 7, 0, 1, [25, 0, 3, 0]]);
  assert.deepEqual(family(base, "radio-group").companionImports, ["@base-ui/react/radio"]);
  assert.equal(family(base, "radio").coverage, null);
  assert.equal(family(base, "checkbox-group").classification, "eligible");
  assert.equal(family(base, "unstable-use-media-query").classification, "experimental");
  assert.ok(base.internalSubpaths.includes("internals/use-button"));
  assert.equal(family(radix, "unstable-one-time-password-field").classification, "experimental");
  assert.equal(family(radix, "internal").classification, "internal");
  assert.equal(family(radix, "accessible-icon").classification, "utility");
  assert.equal(family(radix, "form").classification, "eligible");
});

test("pinned exports distinguish values, aliases, declaration references and enum props", () => {
  assert.deepEqual(base.subpaths.switch.values, ["Switch"]);
  assert.ok(base.subpaths.switch.typeNames.includes("SwitchRootProps"));
  assert.ok(!base.root.values.includes("SwitchRoot"));
  assert.deepEqual(family(base, "radio").discoveredExports.parts.map(part => part.names), [["Indicator"], ["Root"]]);
  const select = parts(family(radix, "select"), "Root");
  assert.deepEqual(select.declarations, ["@radix-ui/react-select/dist/index.d.mts"]);
  assert.ok(select.names.includes("Select"));
  const accordion = parts(family(radix, "accordion"), "Root");
  assert.deepEqual(accordion.props.find(prop => prop.name === "type"), { name: "type", kind: "enum", values: ["multiple", "single"], optional: false });
  assert.ok(parts(family(radix, "dialog"), "WarningProvider").deprecated);
});

test("reconciliation rejects unknown public entry points, stale rows and duplicate identities", () => {
  const [lib, radixLibrary] = installed;
  const review = reviewedInventory[lib.id];
  const extra = { ...lib, subpaths: { ...lib.subpaths, surprise: lib.subpaths.switch } };
  assert.throws(() => reconcileLibrary(extra, review), /surprise: unclassified installed subpath/);
  const newRoot = { ...radixLibrary, root: { ...radixLibrary.root, values: [...radixLibrary.root.values, "NewFamily"] } };
  assert.throws(() => reconcileLibrary(newRoot, reviewedInventory[radixLibrary.id]), /unclassified root value export NewFamily/);
  assert.throws(() => reconcileLibrary(lib, { ...review, version: "1.9.0" }), /stale inventory review/);
  assert.throws(() => reconcileLibrary(lib, { ...review, entries: [...review.entries, review.entries[0]] }), /duplicate accordion/);
  const amended = structuredClone(review);
  amended.entries.find(row => row.path === "radio").family = "unrelated";
  assert.throws(() => reconcileLibrary(lib, amended), /missing eligible parent family/);
  amended.entries[0].name = "AccordionRoot";
  assert.throws(() => reconcileLibrary(lib, amended), /reviewed name is not a runtime export/);
});

test("invalid and stale descriptors fail closed before generating metadata", () => {
  const broken = update => () => build({ descriptors: mutateDescriptor(update) });
  assert.throws(broken((p, doc) => doc.libraries[0].components.push(p)), /duplicate switch/);
  assert.throws(broken(p => { p.parts[0].fields.width = { kind: "token", ref: "color.primary" }; }), /incompatible reference/);
  assert.throws(broken(p => { p.evidence.docs = "https://base-ui.com/react/components/checkbox.md"; }), /documentation does not match/);
  assert.throws(broken(p => { p.parts[0].states[0].when[0].name = "data-unchecked"; p.parts[0].states[1].when[0].name = "data-checked"; }), /attribute conditions differ/);
  assert.throws(broken(p => { p.parts[1].export = "Nonexistent"; }), /anatomy differs/);
  assert.throws(broken(p => { p.evidence.types.push("@base-ui/react/switch/Missing.d.ts"); }), /missing declaration evidence/);
  assert.throws(broken(p => { p.evidence.types = p.evidence.types.filter(ref => !ref.includes("ThumbDataAttributes")); }), /missing installed declaration evidence for data-checked/);
  assert.throws(broken(p => { p.props.push({ part: "root", name: "defaultOpen", kind: "boolean" }); }), /disagrees with pinned prop declarations/);
  assert.throws(() => build({ evidence: { ...probeEvidence, "base-ui/button": probeEvidence["base-ui/switch"] } }), /evidence without descriptor/);
  assert.throws(() => readEvidenceReference(projectRoot, "radix-ui", "radix-ui/../package.json"), /Invalid declaration reference/);
});

test("companion import verification rejects unreviewed imports and missing companion declarations", () => {
  const mutate = change => build({ descriptors: mutateDescriptor((_, doc) => change(doc.libraries[0].components.find(c => c.id === "radio-group"))) });
  assert.throws(() => mutate(c => { c.imports[0].from = "@base-ui/react/checkbox"; }), /companion import does not match reviewed anatomy/);
  assert.throws(() => mutate(c => { c.evidence.types = c.evidence.types.filter(ref => ref !== "@base-ui/react/radio/index.d.mts"); }), /missing declaration evidence for companion import/);
});

test("coverage promotion requires evidence and does not promote unreviewed discoveries", () => {
  assert.equal(coverageStatus(false, undefined, "sample"), "discovered");
  assert.equal(coverageStatus(true, undefined, "sample"), "metadata-verified");
  assert.equal(coverageStatus(true, { preview: "Specimen browser test" }, "sample"), "preview-ready");
  assert.equal(coverageStatus(true, { preview: "Specimen browser test", acceptance: "Consumer tests" }, "sample"), "fully-accepted");
  assert.throws(() => coverageStatus(true, { acceptance: "Consumer tests" }, "sample"), /before acceptance/);
  assert.throws(() => build({ promotions: { "base-ui/button": { preview: "Example" } } }), /requires verified metadata/);
  assert.throws(() => build({ promotions: { "radix-primitives/absent": { preview: "Example" } } }), /without inventory entry/);
  assert.deepEqual(base.entries.filter(entry => entry.coverage === "preview-ready").map(entry => entry.id), ["accordion", "dialog", "radio-group", "switch", "tabs"]);
  assert.deepEqual(radix.entries.filter(entry => entry.coverage === "preview-ready").map(entry => entry.id), ["accordion", "dialog", "switch"]);
});

test("generation is repeatable, checks exact bytes and detects missing or stale output", () => {
  const files = catalogFiles(catalog);
  assert.deepEqual(catalogFiles(buildCatalog()), files);
  assert.deepEqual(JSON.parse(files["inventory.json"]), catalog.inventory);
  assert.deepEqual(checkCatalogFiles(files, load), []);
  assert.deepEqual(checkCatalogFiles(files, name => name === "inventory.json" ? files[name].trimEnd() : files[name]), ["inventory.json"]);
  assert.deepEqual(checkCatalogFiles(files, name => {
    if (name === "metadata.json") throw Object.assign(new Error("missing"), { code: "ENOENT" });
    return files[name];
  }), ["metadata.json"]);
  assert.throws(() => checkCatalogFiles(files, () => { throw Object.assign(new Error("permission denied"), { code: "EACCES" }); }), /permission denied/);
});

test("generated probe metadata is directly consumable by the accepted style engine", () => {
  const metadata = validateNativeMetadata(JSON.parse(load("metadata.json")));
  const dialog = findNativeComponent(metadata, "radix-primitives", "dialog");
  assert.equal(dialog.portal.containerProp, "container");
  assert.deepEqual(getStyleCapabilities(dialog, "content", "base")["border-radius"], { kind: "token", ref: "shape.md" });
  const engine = createStyleEngine(metadata, createStyleOverrides(), resolveFoundation(createFoundation()));
  const css = emitScopedCss(engine, { library: "base-ui", component: "switch", scope: "probe" });
  assert.match(css, /data-bui-mode="dark"\]\[data-checked\]\) \{\n  background-color: #f47247;/);
  assert.throws(() => findNativeComponent(metadata, "base-ui", "button"), /unknown native library or component/);
});

test("a reviewed direct-export component extends the generated catalog without resolver changes", () => {
  const button = {
    id: "button", name: "Button", category: "inputs", import: { from: "@base-ui/react/button", name: "Button" },
    parts: [{ id: "root", export: null, parent: null, render: "element", attach: "className", fields: { color: { kind: "literal", value: "#112233" } }, states: [] }],
    props: [], cssVariables: [], portal: null, binding: "test-button", structural: [], example: "Test-only descriptor.", unsupported: [],
    evidence: { docs: "https://base-ui.com/react/components/button.md", types: ["@base-ui/react/button/index.d.mts"] },
  };
  const descriptors = mutateDescriptor((_, doc) => doc.libraries[0].components.push(button));
  const extended = build({ descriptors, evidence: { ...probeEvidence, "base-ui/button": { parts: ["Button"], targets: ["Button"] } } });
  assert.equal(family(extended.inventory.libraries[0], "button").coverage, "metadata-verified");
  const engine = createStyleEngine(extended.metadata, createStyleOverrides(), resolveFoundation(createFoundation()));
  assert.match(emitScopedCss(engine, { library: "base-ui", component: "button", scope: "new" }), /bui-base-ui_button_root.*\{\n  color: #112233;/);
});
