import { architectureProbeMetadata } from "../../app/studio/catalog/architecture-probes.ts";
import { findNativeComponent, getStyleCapabilities, validateNativeMetadata } from "../../app/studio/style/metadata.ts";
import { compare, extractInstalled, projectRoot, readEvidenceReference } from "./extract.mjs";
import { previewPromotions, probeEvidence, reviewedInventory } from "./reviewed.mjs";

export const coverageStages = Object.freeze(["discovered", "metadata-verified", "preview-ready", "fully-accepted"]);
const classifications = new Set(["eligible", "compound-part", "provider", "utility", "hook", "experimental", "types-only", "internal", "deprecated"]);
const names = entries => entries.map(entry => entry.name);
const sorted = list => [...list].sort(compare);
const sameSet = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const idPattern = /^[a-z][a-z0-9-]{0,47}$/;
const docsPattern = /^https:\/\/(?:base-ui\.com|www\.radix-ui\.com)\/[a-zA-Z0-9/._#-]+$/;

function unique(list, key, where) {
  const seen = new Set();
  for (const item of list) {
    const value = key(item);
    if (seen.has(value)) throw new Error(`${where}: duplicate ${value}`);
    seen.add(value);
  }
}

export function reconcileLibrary(library, review) {
  if (!review || review.version !== library.version) throw new Error(`${library.id}: missing or stale inventory review for ${library.version}`);
  if (!review.sources.length || review.sources.some(link => !docsPattern.test(link))) throw new Error(`${library.id}: missing official inventory sources`);
  unique(review.entries, row => row.id, library.id);
  unique(review.entries, row => row.path, library.id);
  unique(review.entries.filter(row => row.name !== null), row => row.name, library.id);
  const classifiedPaths = new Set(review.entries.map(row => row.path));
  const externalPaths = Object.keys(library.subpaths);
  for (const path of externalPaths) if (!classifiedPaths.has(path)) throw new Error(`${library.id}/${path}: unclassified installed subpath`);
  const accounted = new Set();
  for (const row of review.entries) {
    const where = `${library.id}/${row.id}`;
    if (!idPattern.test(row.id) || !classifications.has(row.classification)) throw new Error(`${where}: invalid review identity or classification`);
    if (!Object.hasOwn(library.subpaths, row.path)) throw new Error(`${where}: stale or missing installed subpath ${row.path}`);
    if (row.docs !== null && !docsPattern.test(row.docs)) throw new Error(`${where}: invalid official documentation link`);
    if (row.classification === "eligible" && (!row.docs || !row.name || row.reason || row.family)) throw new Error(`${where}: eligible family requires an export and official docs, not an exclusion`);
    if (row.classification !== "eligible" && !row.reason?.trim()) throw new Error(`${where}: exclusion reason is required`);
    if (row.classification === "compound-part" && !review.entries.some(r => r.id === row.family && r.classification === "eligible")) throw new Error(`${where}: missing eligible parent family`);
    if (row.family && row.classification !== "compound-part") throw new Error(`${where}: unexpected parent family`);
    const subpath = `${library.package}/${row.path}`;
    if (library.imports === "subpath") {
      for (const name of library.subpaths[row.path].values) {
        if (library.hasSameExport(subpath, name, library.package)) accounted.add(name);
      }
      if (row.name && !library.subpaths[row.path].values.includes(row.name)) throw new Error(`${where}: reviewed name is not a runtime export`);
    } else if (row.name) {
      if (!library.namespaceMatchesSubpath(library.package, row)) throw new Error(`${where}: root namespace does not match installed subpath`);
      accounted.add(row.name);
    }
  }
  for (const name of library.root.values) if (!accounted.has(name)) throw new Error(`${library.id}: unclassified root value export ${name}`);
}

function verifyDescriptor(library, component, row, rows, review, root) {
  const where = `${library.id}/${component.id}`;
  if (!review || !row || row.classification !== "eligible") throw new Error(`${where}: descriptor is missing eligible inventory or review evidence`);
  const from = library.imports === "subpath" ? `${library.package}/${row.path}` : library.package;
  if (component.import.from !== from || component.import.name !== row.name || component.evidence.docs !== row.docs) {
    throw new Error(`${where}: descriptor import or documentation does not match the inventory`);
  }
  const referenced = component.evidence.types.map(ref => [ref, readEvidenceReference(root, library.package, ref)]);
  const entryRef = `${library.package}/${library.imports === "subpath" ? library.subpaths[row.path].declaration : library.root.declaration}`;
  if (!component.evidence.types.includes(entryRef)) throw new Error(`${where}: missing declaration evidence for the native import`);
  const extraProps = [...names(component.props), ...(component.portal ? [component.portal.containerProp] : [])];
  const imported = new Map([[undefined, library.readExport(from, row.name, extraProps)]]);
  if (library.imports === "umbrella" && !imported.get(undefined).parts.some(part => part.declarations.some(ref => component.evidence.types.includes(ref)))) {
    throw new Error(`${where}: missing declaration evidence from the namespace implementation`);
  }
  for (const companion of component.imports ?? []) {
    const companionRow = rows.find(candidate => {
      const path = library.imports === "subpath" ? `${library.package}/${candidate.path}` : library.package;
      return candidate.family === component.id && candidate.name === companion.name && path === companion.from;
    });
    if (!companionRow) throw new Error(`${where}: companion import does not match reviewed anatomy`);
    const ref = `${library.package}/${library.subpaths[companionRow.path].declaration}`;
    if (!component.evidence.types.includes(ref)) throw new Error(`${where}: missing declaration evidence for companion import ${companion.id}`);
    imported.set(companion.id, library.readExport(companion.from, companion.name, extraProps));
  }
  const lookupName = part => part.export ?? imported.get(part.importId).name;
  const toExportName = part => part.importId ? `${part.importId}.${lookupName(part)}` : lookupName(part);
  const partFact = part => imported.get(part.importId).parts.find(item => item.names.includes(lookupName(part)) && !item.deprecated);
  if (!sameSet(component.parts.map(toExportName), review.parts)) throw new Error(`${where}: native anatomy differs from reviewed evidence`);
  const attached = component.parts.filter(part => part.attach === "className").map(toExportName);
  if (!sameSet(attached, review.targets)) throw new Error(`${where}: class targets differ from reviewed evidence`);
  for (const part of component.parts) {
    const native = toExportName(part);
    const facts = partFact(part);
    if (!facts) throw new Error(`${where}/${part.id}: part missing from installed declarations`);
    if (part.attach === "className" && !names(facts.props).includes("className")) throw new Error(`${where}/${part.id}: className is absent in pinned types`);
    if (part.attach === "className") for (const state of ["base", ...part.states.map(state => state.id)]) getStyleCapabilities(component, part.id, state);
    const attrs = part.states.flatMap(state => state.when.filter(condition => condition.kind === "attribute")
      .map(condition => `${state.id}:${condition.name}${condition.equals === undefined ? "" : `=${condition.equals}`}`));
    if (!sameSet(new Set(attrs), review.attributes?.[native] ?? [])) throw new Error(`${where}/${part.id}: native attribute conditions differ from reviewed evidence`);
    const variables = component.cssVariables.filter(item => item.part === part.id).map(item => item.name);
    if (!sameSet(variables, review.variables?.[native] ?? [])) throw new Error(`${where}/${part.id}: CSS variables differ from reviewed evidence`);
    if (library.attributeDeclarations && (attrs.length || variables.length)) {
      const dirs = facts.declarations.map(ref => ref.slice(0, ref.lastIndexOf("/") + 1));
      for (const name of [...attrs, ...variables]) {
        const spelling = name.slice(name.indexOf(":") + 1).split("=")[0];
        if (!referenced.some(([ref, source]) => dirs.some(dir => ref.startsWith(dir)) && (source.includes(`"${spelling}"`) || source.includes(`'${spelling}'`)))) {
          throw new Error(`${where}/${part.id}: missing installed declaration evidence for ${spelling}`);
        }
      }
    }
  }
  for (const key of [...Object.keys(review.attributes ?? {}), ...Object.keys(review.variables ?? {})]) {
    if (!component.parts.some(part => toExportName(part) === key)) throw new Error(`${where}: evidence refers to an absent descriptor part ${key}`);
  }
  for (const prop of component.props) {
    const part = component.parts.find(item => item.id === prop.part);
    const native = partFact(part).props.find(item => item.name === prop.name);
    if (native?.deprecated || native?.kind !== prop.kind || (prop.kind === "enum" && prop.choices.some(choice => !native.values.includes(choice)))) {
      throw new Error(`${where}/${prop.part}: ${prop.name} disagrees with pinned prop declarations`);
    }
  }
  const portal = component.portal && component.parts.find(part => part.id === component.portal.part);
  const portalEvidence = portal ? `${toExportName(portal)}.${component.portal.containerProp}` : undefined;
  if (review.portal !== portalEvidence || (portal && !names(partFact(portal).props).includes(component.portal.containerProp))) throw new Error(`${where}: stale portal evidence`);
}

export function buildCatalog({ root = projectRoot, installed = extractInstalled(root), inventory = reviewedInventory, descriptors = architectureProbeMetadata, evidence = probeEvidence, promotions = previewPromotions } = {}) {
  const metadata = validateNativeMetadata(descriptors);
  if (!sameSet(Object.keys(inventory), installed.map(lib => lib.id))) throw new Error("Inventory library IDs do not match pinned extraction");
  if (!sameSet(metadata.libraries.map(lib => lib.id), installed.map(lib => lib.id))) throw new Error("Metadata library IDs do not match pinned extraction");
  const remainingEvidence = new Set(Object.keys(evidence));
  const remainingPromotions = new Set(Object.keys(promotions));
  const libraries = [...installed].sort((a, b) => compare(a.id, b.id)).map(library => {
    const { id, package: pkg, version } = library;
    const review = inventory[id];
    reconcileLibrary(library, review);
    const native = metadata.libraries.find(lib => lib.id === id);
    if (native.package !== pkg || native.version !== version) throw new Error(`${id}: descriptor package/version mismatch`);
    for (const component of native.components) {
      const key = `${id}/${component.id}`;
      verifyDescriptor(library, findNativeComponent(metadata, id, component.id), review.entries.find(row => row.id === component.id), review.entries, evidence[key], root);
      remainingEvidence.delete(key);
    }
    const entries = [...review.entries].sort((a, b) => compare(a.id, b.id)).map(row => {
      const { id: entryId, name, path, docs, classification, reason, family } = row;
      const entryPoint = library.subpaths[path];
      const from = library.imports === "subpath" ? `${pkg}/${path}` : pkg;
      const facts = name ? library.readExport(from, name) : null;
      if (classification === "eligible" && (facts.deprecated || !facts.parts.length)) throw new Error(`${id}/${entryId}: eligible export is deprecated or has no native candidates`);
      const companion = review.entries.filter(other => other.family === entryId).map(other => `${pkg}/${other.path}`);
      const entry = {
        id: entryId, classification, ...(reason ? { reason } : {}), ...(family ? { family } : {}), docs,
        import: name ? { from, name, subpath: `${pkg}/${path}` } : null, declaration: entryPoint.declaration,
        ...(companion.length ? { companionImports: sorted(companion) } : {}),
        ...(facts ? { discoveredExports: facts } : {}),
      };
      const key = `${id}/${entryId}`;
      const hasMetadata = native.components.some(component => component.id === entryId);
      if (Object.hasOwn(promotions, key)) remainingPromotions.delete(key);
      const promotion = promotions[key];
      const coverage = coverageStatus(hasMetadata, promotion, key);
      if (classification !== "eligible") {
        if (promotion) throw new Error(`${key}: exclusions cannot be promoted`);
        return { ...entry, coverage: null };
      }
      return {
        ...entry, coverage,
        limitation: coverage === "discovered" ? "Export discovery only; native targets, states and editable capabilities are unverified." :
          coverage === "metadata-verified" ? "Probe metadata only; no executable binding or browser acceptance." :
          coverage === "preview-ready" ? "Native preview evidence exists; full acceptance is not recorded." : null,
        ...(promotion ? { verification: { preview: promotion.preview, ...(promotion.acceptance ? { acceptance: promotion.acceptance } : {}) } } : {}),
      };
    });
    return { id, package: pkg, version, sources: [...review.sources].sort(compare), root: library.root,
      internalSubpaths: library.internalSubpaths, subpaths: library.subpaths, totals: coverageTotals(entries), entries };
  });
  if (remainingEvidence.size) throw new Error(`Review evidence without descriptor: ${sorted(remainingEvidence).join(", ")}`);
  if (remainingPromotions.size) throw new Error(`Coverage promotion without inventory entry: ${sorted(remainingPromotions).join(", ")}`);
  return { metadata, inventory: { format: "bambiui.native-inventory", version: 1, libraries } };
}

export function coverageStatus(hasMetadata, evidence, key) {
  if (evidence === undefined) return hasMetadata ? "metadata-verified" : "discovered";
  const valid = value => typeof value === "string" && value.length <= 256 && value.trim().length > 0;
  if (!hasMetadata || !evidence || typeof evidence !== "object" || Object.keys(evidence).some(key => !["preview", "acceptance"].includes(key)) ||
      !valid(evidence.preview) || (Object.hasOwn(evidence, "acceptance") && !valid(evidence.acceptance))) {
    throw new Error(`${key}: promotion requires verified metadata and recorded preview evidence before acceptance`);
  }
  return evidence.acceptance ? "fully-accepted" : "preview-ready";
}

function coverageTotals(entries) {
  const stages = Object.fromEntries(coverageStages.map(stage => [stage, entries.filter(entry => entry.coverage === stage).length]));
  const excluded = entries.filter(entry => entry.coverage === null && !["internal", "compound-part"].includes(entry.classification));
  const eligible = entries.filter(entry => entry.coverage !== null).length;
  return { inventoried: eligible + excluded.length, eligible, excluded: excluded.length,
    compoundCompanions: entries.filter(entry => entry.classification === "compound-part").length,
    internalAggregateEntries: entries.filter(entry => entry.classification === "internal").length,
    coverage: stages };
}

export function catalogFiles(catalog) {
  // Reviewable row-oriented JSON: full discovery records are wide, but a family
  // diff stays within its own line. The metadata artifact is the unmodified #7 schema.
  const inventory = catalog.inventory;
  const libraries = inventory.libraries.map(({ entries, subpaths, ...library }) => {
    const rows = entries.map(row => `        ${JSON.stringify(row)}`).join(",\n");
    const paths = Object.entries(subpaths).map(([key, value]) => `        ${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(",\n");
    const header = JSON.stringify(library, null, 2).slice(2, -2).split("\n").map(line => `    ${line}`).join("\n");
    return `    {\n${header},\n      "subpaths": {\n${paths}\n      },\n      "entries": [\n${rows}\n      ]\n    }`;
  });
  return {
    "inventory.json": `{\n  "format": ${JSON.stringify(inventory.format)},\n  "version": ${inventory.version},\n  "libraries": [\n${libraries.join(",\n")}\n  ]\n}\n`,
    "metadata.json": `${JSON.stringify(catalog.metadata, null, 2)}\n`,
  };
}
