import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { validateNativeMetadata } from "../style/metadata.ts";
import { architectureProbeMetadata } from "./architecture-probes.ts";
import { nativeLibraryPins } from "./pins.ts";

const require = createRequire(import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8"));
const metadata = validateNativeMetadata(architectureProbeMetadata);
const packageFile = name => require.resolve(`${name}/package.json`);

function evidenceFile(name, context) {
  const parts = name.split("/");
  const pkg = parts.splice(0, name.startsWith("@") ? 2 : 1).join("/");
  const resolveFromPackage = createRequire(packageFile(context));
  // Some Radix subpackages do not export package.json; walk from the resolved entry.
  for (let directory = dirname(resolveFromPackage.resolve(pkg)); ; directory = dirname(directory)) {
    const candidate = join(directory, "package.json");
    if (existsSync(candidate) && JSON.parse(readFileSync(candidate, "utf8")).name === pkg) return join(directory, ...parts);
    if (directory === dirname(directory)) throw new Error(`No package root for ${pkg}`);
  }
}

test("all probe pins and installed evidence paths match exact packages", () => {
  for (const { id, package: name, version, components } of metadata.libraries) {
    assert.deepEqual(nativeLibraryPins[id], { package: name, version });
    assert.equal(manifest.dependencies[name], version);
    const installed = JSON.parse(readFileSync(packageFile(name), "utf8"));
    assert.equal(installed.version, version);
    for (const primitive of components) {
      for (const path of primitive.evidence.types) assert.ok(readFileSync(evidenceFile(path, name), "utf8").length > 0);
    }
  }
});

test("pinned declarations expose the actual probe imports, native parts, className targets and props", () => {
  const lines = [
    'import type { ComponentProps, ElementType } from "react";',
    'type Assert<T extends true> = T;',
    'type Props<T extends ElementType> = ComponentProps<T>;',
    'type Has<T, K> = K extends keyof T ? true : false;',
    'type Class<T> = "className" extends keyof T ? true : false;',
  ];
  for (const [componentIndex, component] of metadata.libraries.flatMap(l => l.components).entries()) {
    const imports = new Map();
    for (const [index, source] of [component.import, ...(component.imports ?? [])].entries()) {
      const alias = `Probe${componentIndex}_${index}`;
      imports.set(source.id, alias);
      lines.push(`import type { ${source.name} as ${alias} } from ${JSON.stringify(source.from)};`);
    }
    for (const [partIndex, part] of component.parts.entries()) {
      const props = `Props${componentIndex}_${partIndex}`;
      const nativeType = `typeof ${imports.get(part.importId)}${part.export ? `.${part.export}` : ""}`;
      lines.push(`type ${props} = Props<${nativeType}>;`);
      if (part.attach === "className") lines.push(`type ClassCheck${props} = Assert<Class<${props}>>;`);
      const nativeProps = component.props.filter(prop => prop.part === part.id);
      if (component.portal?.part === part.id) nativeProps.push({ name: component.portal.containerProp });
      for (const { name } of nativeProps) lines.push(`type Check${props}_${name} = Assert<Has<${props}, ${JSON.stringify(name)}>>;`);
    }
  }
  const virtual = fileURLToPath(new URL("./probe-types.mts", import.meta.url));
  const options = {
    strict: true, noEmit: true, skipLibCheck: true, types: [],
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"], target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
  };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (path, ...args) => path === virtual
    ? ts.createSourceFile(virtual, lines.join("\n"), ts.ScriptTarget.ES2022, true)
    : original(path, ...args);
  const program = ts.createProgram([virtual], options, host);
  const messages = ts.getPreEmitDiagnostics(program).map(d => {
    const line = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line : -1;
    return `${lines[line] ?? ""} ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`;
  });
  assert.deepEqual(messages, []);
});
