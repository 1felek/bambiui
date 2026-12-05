import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const here = new URL("./", import.meta.url);
const names = readdirSync(here).filter(file => file.endsWith(".ts"));
const foundationFiles = ["resolve.ts", "schema.ts", "color-math.ts", "units.ts"];

test("the style engine depends only on itself and the foundation and compiles without DOM or framework globals", () => {
  for (const name of names) {
    const source = readFileSync(new URL(name, here), "utf8");
    const { importedFiles, referencedFiles, typeReferenceDirectives, libReferenceDirectives } = ts.preProcessFile(source, true, true);
    for (const { fileName } of importedFiles) {
      assert.ok((fileName.startsWith("./") && names.includes(fileName.slice(2))) ||
        (fileName.startsWith("../foundation/") && foundationFiles.includes(fileName.slice("../foundation/".length))), `${name}: ${fileName}`);
    }
    assert.deepEqual([...referencedFiles, ...typeReferenceDirectives, ...libReferenceDirectives], []);
  }
  const program = ts.createProgram(names.map(name => fileURLToPath(new URL(name, here))), {
    strict: true, noEmit: true, allowImportingTsExtensions: true, isolatedModules: true, types: [],
    lib: ["lib.es2022.d.ts"], target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
  });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d => ts.flattenDiagnosticMessageText(d.messageText, "\n")), []);
});
