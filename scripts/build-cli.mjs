// Bundles the CLI with the catalog, the engine and every example into one file without dependencies.
import { chmod, readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = new URL("../", import.meta.url), path = name => fileURLToPath(new URL(name, root));
const folder = "app/token-studio/examples/";
const names = (await readdir(path(folder))).filter(name => name.endsWith(".tsx")).sort();
const examples = Object.fromEntries(await Promise.all(names.map(async name => [name.slice(0, -4), await readFile(path(folder + name), "utf8")])));
const { version } = JSON.parse(await readFile(path("cli/package.json"), "utf8"));
// The versions a project is measured against: those this repository is built and tested with. Nothing else of its package.json goes into the bundle.
const { dependencies } = JSON.parse(await readFile(path("package.json"), "utf8")), tested = Object.fromEntries(["@base-ui/react", "@tanstack/react-table"].map(name => [name, dependencies[name]]));
// Tests that run at the same time each build their own copy.
const outfile = process.argv[2] ?? path("cli/dist/bambiui.mjs");
await build({
  entryPoints: [path("cli/index.ts")], outfile, bundle: true, platform: "node", target: "node20", format: "esm", banner: { js: "#!/usr/bin/env node" },
  define: { BAMBIUI_TESTED: JSON.stringify(tested), BAMBIUI_VERSION: JSON.stringify(version), BAMBIUI_EXAMPLES: JSON.stringify(examples) }, logLevel: "warning",
});
await chmod(outfile, 0o755);
