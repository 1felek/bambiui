import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const directory = new URL("./", import.meta.url);
const imports = (name) => ts.preProcessFile(readFileSync(new URL(name, directory), "utf8"), true, true)
  .importedFiles.map(entry => entry.fileName);
const native = /^(?:@base-ui\/react|radix-ui)(?:\/|$)/;

test("native implementation imports stay in composition bindings, outside the shared host", () => {
  for (const name of readdirSync(directory).filter(file => /\.tsx?$/.test(file))) {
    const dependencies = imports(name);
    if (name.endsWith("-bindings.tsx")) {
      assert.ok(dependencies.some(path => native.test(path)), `${name} imports its native primitives`);
      assert.ok(!dependencies.some(path => /^\.\.\/(?:foundation|style)\//.test(path)), `${name} does not resolve tokens, overrides or editable styles`);
    } else {
      assert.ok(!dependencies.some(path => native.test(path)), `${name} does not import native primitives`);
      if (name !== "catalog.ts") assert.ok(!dependencies.some(path => path.endsWith("-bindings") || path === "./catalog"), `${name} receives the registry rather than selecting native implementations`);
    }
  }
});
