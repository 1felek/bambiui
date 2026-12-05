import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const directory = new URL("./", import.meta.url);
const files = readdirSync(directory).filter(name => name.endsWith(".ts"));

test("foundation imports stay within the engine and typecheck without DOM or framework globals", () => {
  for (const file of files) {
    const source = readFileSync(new URL(file, directory), "utf8");
    const { importedFiles, referencedFiles, typeReferenceDirectives, libReferenceDirectives } = ts.preProcessFile(source, true, true);
    for (const { fileName } of importedFiles) {
      assert.ok(fileName.startsWith("./") && files.includes(fileName.slice(2)), `${file} imports outside the engine: ${fileName}`);
    }
    assert.deepEqual([...referencedFiles, ...typeReferenceDirectives, ...libReferenceDirectives], [], `${file} uses ambient references`);
  }
  const program = ts.createProgram(files.map(file => fileURLToPath(new URL(file, directory))), {
    strict: true,
    noEmit: true,
    isolatedModules: true,
    allowImportingTsExtensions: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts"],
    types: [],
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.deepEqual(diagnostics.map(diagnostic => ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")), []);
});
