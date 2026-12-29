/* Lets Node.js 20 run the TypeScript of this repository, for the tests of the CLI: node --import ./scripts/typescript-loader.mjs cli/cli.test.mjs. Later versions strip types themselves, and need none of this. */
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import { isMainThread } from "node:worker_threads";

if (isMainThread && !process.features.typescript) register(import.meta.url);

/** The hook of the loader, which Node.js runs in a thread of its own. */
export async function load(url, context, next) {
  if (!/^file:.*\.ts$/.test(url)) return next(url, context);
  const { transform } = await import("esbuild"), { code } = await transform(await readFile(fileURLToPath(url), "utf8"), { loader: "ts", format: "esm", target: "node20", sourcemap: "inline", sourcefile: fileURLToPath(url) });
  return { format: "module", shortCircuit: true, source: code };
}
