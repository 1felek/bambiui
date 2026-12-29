/* For the tests of the CLI: a copy of this repository to build it from, with other components. */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { list } from "../app/token-studio/core.ts";

export const root = fileURLToPath(new URL("../", import.meta.url));
/** What Node.js 20 needs to run the script that builds the CLI. */
export const typescript = process.features.typescript ? [] : ["--import", pathToFileURL(join(root, "scripts/typescript-loader.mjs")).href];
const folder = "app/token-studio/components";

/** A component that stands in for one that is not built yet. It is as long as a real one, and exports `Name` and `NameProps`. */
function standIn(id) {
  const name = id.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join("");
  return `import * as React from "react";\nimport { cx } from "./cx";\n\n/* Stands in for the component until it is built. ${"-".repeat(400)} */\nexport type ${name}Props = React.ComponentPropsWithoutRef<"div">;\nexport const ${name} = React.forwardRef<HTMLDivElement, ${name}Props>(function ${name}({ className, ...props }, ref) {\n  return <div ref={ref} className={cx("bui-${id}", className)} {...props} />;\n});\n`;
}

/** Copies what the CLI is built from into `copy`. `build(out)` bundles it, `path(name)` is a file of its components, and `sources()` has them all. `complete()` gives a stand-in to every family without a component. `plain()` gives one to all, with examples that import nothing, so that `without(ids)` can take any away, whichever are built. */
export function repository(copy) {
  for (const path of ["cli", "app/token-studio", "scripts", "package.json"]) cpSync(join(root, path), join(copy, path), { recursive: true, filter: from => !from.endsWith("dist") });
  symlinkSync(join(root, "node_modules"), join(copy, "node_modules"), "junction"); // which needs no rights on Windows
  const path = name => join(copy, folder, name);
  const sources = () => Object.fromEntries(readdirSync(path(""), { recursive: true }).filter(name => /\.tsx?$/.test(name)).map(name => [name.replaceAll("\\", "/"), readFileSync(path(name), "utf8")]));
  return {
    path, sources,
    build: out => { execFileSync(process.execPath, [...typescript, join(copy, "scripts/build-cli.mjs"), out], { cwd: copy }); return readFileSync(out, "utf8"); },
    without: ids => ids.forEach(id => rmSync(path(`${id}.tsx`))),
    plain: () => list.forEach(({ id }) => { writeFileSync(path(`${id}.tsx`), standIn(id)); writeFileSync(path(`examples/${id}.tsx`), `"use client";\nexport const Default = () => <div className="bui-${id}" />;\n`); }),
    complete: () => list.filter(({ id }) => !existsSync(path(`${id}.tsx`))).forEach(({ id }) => writeFileSync(path(`${id}.tsx`), standIn(id))),
  };
}
