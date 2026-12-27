// Bundles the CLI with the catalog, the engine and the component sources into one file without dependencies.
import { createHash } from "node:crypto";
import { chmod, readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { closure } from "../app/token-studio/sources.ts";

const root = new URL("../", import.meta.url), path = name => fileURLToPath(new URL(name, root));
// Each component with its examples and what it imports, by its path below this folder. `add` writes these texts as they are.
const folder = "app/token-studio/components/", names = (await readdir(path(folder), { recursive: true })).map(name => name.replaceAll("\\", "/")).filter(name => /\.tsx?$/.test(name)).sort();
const sources = Object.fromEntries(await Promise.all(names.map(async name => [name, await readFile(path(folder + name), "utf8")])));
closure(sources, names); // throws when a file imports one that is not there, or files import each other
// The examples that 0.3 to 0.5 copied, by which the CLI recognizes an unedited one. No text changed between those releases.
const showcases = Object.fromEntries(Object.entries(JSON.parse(await readFile(path("app/token-studio/fixtures/showcases.json"), "utf8"))).map(([id, text]) => [id, createHash("sha256").update(text).digest("hex")]));
const { version } = JSON.parse(await readFile(path("cli/package.json"), "utf8"));
// The versions a project is measured against: those this repository is built and tested with. Nothing else of its package.json goes into the bundle.
const { dependencies } = JSON.parse(await readFile(path("package.json"), "utf8")), tested = Object.fromEntries(["@base-ui/react", "@tanstack/react-table"].map(name => [name, dependencies[name]]));
// Tests that run at the same time each build their own copy.
const outfile = process.argv[2] ?? path("cli/dist/bambiui.mjs");
await build({
  entryPoints: [path("cli/index.ts")], outfile, bundle: true, platform: "node", target: "node20", format: "esm", banner: { js: "#!/usr/bin/env node" },
  define: { BAMBIUI_TESTED: JSON.stringify(tested), BAMBIUI_VERSION: JSON.stringify(version), BAMBIUI_SOURCES: JSON.stringify(sources), BAMBIUI_SHOWCASES: JSON.stringify(showcases) }, logLevel: "warning",
});
await chmod(outfile, 0o755);
