import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { nativeLibraryPins } from "../../app/studio/catalog/pins.ts";

export const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
export const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const sorted = values => [...values].sort(compare);
const manifest = path => JSON.parse(readFileSync(path, "utf8"));
const importTypes = item => item?.import?.types;
const requireFrom = root => createRequire(join(root, "package.json"));

export function checkPin(pin, specifier, installed) {
  if (specifier !== pin.version || installed.name !== pin.package || installed.version !== pin.version) {
    throw new Error(`${pin.package}: expected manifest and installed version ${pin.version}; found specifier ${specifier}, installed ${installed.name}@${installed.version}`);
  }
}

function baseSurface(pkg) {
  const { exports } = pkg;
  const publicPaths = Object.keys(exports).filter(key => key.startsWith("./") && key !== "./package.json" && !key.startsWith("./internals/"));
  if (publicPaths.some(key => key.includes("*"))) throw new Error(`${pkg.name}: unexpected public export wildcard`);
  return {
    root: importTypes(exports["."]),
    subpaths: Object.fromEntries(publicPaths.sort(compare).map(key => [key.slice(2), importTypes(exports[key])])),
    internalSubpaths: sorted(Object.keys(exports).filter(key => key.startsWith("./internals/")).map(key => key.slice(2))),
  };
}

function radixSurface(pkg, root) {
  const { exports } = pkg;
  const wildcard = exports["./*"]?.import;
  if (wildcard?.types !== "./dist/*.d.mts" || wildcard.default !== "./dist/*.mjs" ||
      Object.keys(exports).some(key => ![".", "./*", "./package.json"].includes(key))) {
    throw new Error(`${pkg.name}: unexpected umbrella subpath export map`);
  }
  const dist = join(root, "dist");
  const files = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter(file => file.isFile()).map(file => relative(dist, join(file.parentPath, file.name)).split(sep).join("/"));
  const declarations = new Set(files.filter(file => file.endsWith(".d.mts")));
  const runtime = new Set(files.filter(file => file.endsWith(".mjs")));
  for (const file of runtime) if (!declarations.has(file.replace(/\.mjs$/, ".d.mts"))) throw new Error(`${pkg.name}/${file}: missing declaration entry`);
  const subpaths = Object.fromEntries(sorted(declarations).filter(file => file !== "index.d.mts").map(file => {
    const subpath = file.slice(0, -6);
    if (!runtime.has(`${subpath}.mjs`)) throw new Error(`${pkg.name}/${subpath}: missing runtime entry`);
    return [subpath, `./dist/${file}`];
  }));
  return { root: importTypes(exports["."]), subpaths, internalSubpaths: Object.hasOwn(subpaths, "internal") ? ["internal"] : [] };
}

const layouts = {
  "base-ui": { surface: baseSurface, imports: "subpath", attributeDeclarations: true },
  "radix-primitives": { surface: radixSurface, imports: "umbrella", attributeDeclarations: false },
};

// Report only package-relative provenance; do not serialize compiler or pnpm absolute paths.
function declarationRef(file) {
  const name = file.replaceAll("\\", "/");
  const upstream = name.match(/\/node_modules\/((?:@base-ui\/react|@radix-ui\/[a-z0-9-]+|radix-ui)\/.+)$/);
  return upstream?.[1];
}

const dereference = (checker, symbol) => symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
const deprecated = symbol => symbol.getJsDocTags().some(tag => tag.name === "deprecated");
const unionMembers = type => type.isUnion() ? type.types : [type];
const nonAbsent = type => unionMembers(type).filter(member => !(member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)));
function describeProp(types) {
  const items = types.flatMap(nonAbsent);
  if (!items.length) return { kind: "complex" };
  if (items.every(t => t.flags & (ts.TypeFlags.Boolean | ts.TypeFlags.BooleanLiteral))) return { kind: "boolean" };
  if (items.every(t => t.isStringLiteral())) return { kind: "enum", values: sorted(new Set(items.map(t => t.value))) };
  if (items.every(t => t.flags & (ts.TypeFlags.String | ts.TypeFlags.StringLiteral))) return { kind: "string" };
  if (items.every(t => t.isNumberLiteral())) return { kind: "number-enum", values: [...new Set(items.map(t => t.value))].sort((a, b) => a - b) };
  if (items.every(t => t.flags & (ts.TypeFlags.Number | ts.TypeFlags.NumberLiteral))) return { kind: "number" };
  return { kind: "complex" };
}

function componentFacts(checker, symbol, context, extraProps) {
  const signatures = checker.getTypeOfSymbolAtLocation(symbol, context).getCallSignatures();
  if (!signatures.length) return null;
  const branches = signatures.flatMap(signature => {
    const param = signature.getParameters()[0];
    return param ? unionMembers(checker.getTypeOfSymbolAtLocation(param, signature.declaration ?? context)) : [];
  });
  const props = new Map();
  for (const branch of branches) for (const prop of branch.getProperties()) {
    const name = prop.getName();
    const sources = prop.declarations?.filter(d => declarationRef(d.getSourceFile().fileName)) ?? [];
    // Inherited host/React props are not candidate controls. className is the one
    // exception: it is a type-level check of attachment, not proof of DOM forwarding.
    if ((!sources.length && name !== "className" && !extraProps.has(name)) || name.startsWith("__")) continue;
    const slot = props.get(name) ?? { types: [], optional: false, branches: 0, deprecated: false };
    slot.types.push(checker.getTypeOfSymbolAtLocation(prop, context));
    slot.optional ||= Boolean(prop.flags & ts.SymbolFlags.Optional);
    slot.deprecated ||= deprecated(prop);
    slot.branches++;
    props.set(name, slot);
  }
  return {
    props: [...props.entries()].sort(([a], [b]) => compare(a, b)).map(([name, facts]) => ({
      name, ...describeProp(facts.types), optional: facts.optional || facts.branches < branches.length,
      ...(facts.deprecated ? { deprecated: true } : {}),
    })),
  };
}

function symbolRef(symbol) {
  return sorted(new Set((symbol.declarations ?? []).map(d => declarationRef(d.getSourceFile().fileName)).filter(Boolean)));
}

// An `export type *` can surface a symbol that has a runtime value in its
// origin module. Track the public export syntax before consulting symbol flags.
function valueExports(checker, module, seen = new Set()) {
  if (seen.has(module)) return [];
  seen.add(module);
  const named = new Set();
  for (const file of module.declarations?.filter(ts.isSourceFile) ?? []) {
    for (const stmt of file.statements) {
      if (!ts.isExportDeclaration(stmt) || stmt.isTypeOnly) continue;
      if (!stmt.exportClause) {
        const imported = stmt.moduleSpecifier && checker.getSymbolAtLocation(stmt.moduleSpecifier);
        if (imported) for (const symbol of valueExports(checker, imported, seen)) named.add(symbol.getName());
      } else if (ts.isNamespaceExport(stmt.exportClause)) named.add(stmt.exportClause.name.text);
      else for (const item of stmt.exportClause.elements) if (!item.isTypeOnly) named.add(item.name.text);
    }
  }
  seen.delete(module);
  return checker.getExportsOfModule(module).filter(raw => {
    const actual = dereference(checker, raw);
    if (!(actual.flags & (ts.SymbolFlags.Value | ts.SymbolFlags.Module))) return false;
    if (named.has(raw.getName())) return true;
    return (raw.declarations ?? []).some(decl => {
      if (!module.declarations?.includes(decl.getSourceFile())) return false;
      const stmt = ts.isVariableDeclaration(decl) ? decl.parent.parent : decl;
      return ts.canHaveModifiers(stmt) && ts.getModifiers(stmt)?.some(mod => mod.kind === ts.SyntaxKind.ExportKeyword);
    });
  });
}

function describeExport(checker, raw, context, extraProps) {
  const symbol = dereference(checker, raw);
  const name = raw.getName();
  const self = componentFacts(checker, symbol, context, extraProps);
  const parts = [];
  const otherExports = [];
  if (!self && symbol.flags & ts.SymbolFlags.Module) {
    const groups = new Map();
    for (const child of valueExports(checker, symbol)) {
      const actual = dereference(checker, child);
      if (!(actual.flags & ts.SymbolFlags.Value)) continue;
      const group = groups.get(actual) ?? [];
      group.push(child);
      groups.set(actual, group);
    }
    for (const [actual, aliases] of groups) {
      const names = sorted(aliases.map(alias => alias.getName()));
      const facts = names.some(item => /^[A-Z]/.test(item)) && componentFacts(checker, actual, context, extraProps);
      // These are callable candidates, not a verified DOM tree or a class attachment claim.
      if (facts) parts.push({ names, declarations: symbolRef(actual), ...facts, ...(deprecated(actual) ? { deprecated: true } : {}) });
      else otherExports.push(...names);
    }
  }
  if (self) parts.push({ names: [name], declarations: symbolRef(symbol), ...self, ...(deprecated(symbol) ? { deprecated: true } : {}) });
  parts.sort((a, b) => compare(a.names[0], b.names[0]));
  return { name, declarations: symbolRef(symbol), parts, otherExports: sorted(otherExports), ...(deprecated(symbol) ? { deprecated: true } : {}) };
}

export function extractInstalled(root = projectRoot) {
  const require = requireFrom(root);
  const app = manifest(join(root, "package.json"));
  const libraries = Object.entries(nativeLibraryPins).map(([id, pin]) => {
    const packageFile = require.resolve(`${pin.package}/package.json`);
    const pkg = manifest(packageFile);
    checkPin(pin, app.dependencies?.[pin.package], pkg);
    const surface = layouts[id].surface(pkg, dirname(packageFile));
    return { id, ...pin, surface };
  });
  const moduleNames = libraries.flatMap(lib => [lib.package, ...Object.keys(lib.surface.subpaths).map(path => `${lib.package}/${path}`)]);
  const virtual = resolve(root, "catalog-probe.mts");
  const source = moduleNames.map((name, i) => `import * as M${i} from ${JSON.stringify(name)};`).join("\n");
  const options = { strict: true, noEmit: true, skipLibCheck: true, types: [], target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (name, ...args) => name === virtual ? ts.createSourceFile(name, source, ts.ScriptTarget.ES2022, true) : original(name, ...args);
  const program = ts.createProgram([virtual], options, host);
  const file = program.getSourceFile(virtual);
  const errors = program.getSemanticDiagnostics(file);
  if (errors.length) throw new Error(errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, "\n")).join("\n"));
  const checker = program.getTypeChecker();
  const modules = new Map(file.statements.map(statement => {
    const symbol = checker.getSymbolAtLocation(statement.moduleSpecifier);
    const name = statement.moduleSpecifier.text;
    if (!symbol) throw new Error(`${name}: no exported declarations`);
    const exported = checker.getExportsOfModule(symbol);
    const values = valueExports(checker, symbol);
    return [name, { values: new Map(values.map(entry => [entry.getName(), entry])), typeNames: sorted(exported.filter(entry => !values.includes(entry)).map(e => e.getName())) }];
  }));
  function readModule(name, declaration) {
    if (!declaration?.startsWith("./")) throw new Error(`${name}: missing ESM declaration export`);
    const { values, typeNames } = modules.get(name);
    return { declaration: declaration.slice(2), values: sorted(values.keys()), typeNames };
  }
  return libraries.map(({ id, package: name, version, surface }) => ({
    id, package: name, version,
    imports: layouts[id].imports, attributeDeclarations: layouts[id].attributeDeclarations,
    root: readModule(name, surface.root),
    subpaths: Object.fromEntries(Object.entries(surface.subpaths).map(([path, file]) => [path, readModule(`${name}/${path}`, file)])),
    internalSubpaths: surface.internalSubpaths,
    readExport(from, exportName, extraProps = []) {
      const entry = modules.get(from)?.values.get(exportName);
      if (!entry) throw new Error(`${from}: missing public value export ${exportName}`);
      return describeExport(checker, entry, file, new Set(extraProps));
    },
    hasSameExport(from, name, otherFrom, otherName = name) {
      const a = modules.get(from)?.values.get(name);
      const b = modules.get(otherFrom)?.values.get(otherName);
      return Boolean(a && b && dereference(checker, a) === dereference(checker, b));
    },
    namespaceMatchesSubpath(name, subpath) {
      const namespace = modules.get(name)?.values.get(subpath.name);
      const direct = modules.get(`${name}/${subpath.path}`)?.values;
      if (!namespace || !direct) return false;
      const entries = valueExports(checker, dereference(checker, namespace));
      return entries.length === direct.size && entries.every(entry => {
        const match = direct.get(entry.getName());
        return match && dereference(checker, entry) === dereference(checker, match);
      });
    },
  }));
}

export function readEvidenceReference(root, contextPackage, ref) {
  if (!/^(?:@[a-z0-9-]+\/)?[a-z0-9-]+(?:\/[a-zA-Z0-9_-]+)+\.d\.[cm]?ts$/.test(ref)) throw new Error(`Invalid declaration reference: ${ref}`);
  const pinned = requireFrom(root).resolve(`${contextPackage}/package.json`);
  const fromPin = createRequire(pinned);
  const parts = ref.split("/");
  const name = parts.splice(0, ref.startsWith("@") ? 2 : 1).join("/");
  let directory = name === contextPackage ? dirname(pinned) : dirname(fromPin.resolve(name));
  for (;;) {
    const candidate = join(directory, "package.json");
    if (existsSync(candidate) && manifest(candidate).name === name) break;
    if (directory === dirname(directory)) throw new Error(`${ref}: no installed package root`);
    directory = dirname(directory);
  }
  const file = join(directory, ...parts);
  if (relative(directory, file).startsWith("..") || !existsSync(file)) throw new Error(`${ref}: missing declaration evidence`);
  return readFileSync(file, "utf8");
}
