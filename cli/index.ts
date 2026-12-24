import { CliError, run } from "./run.ts";

// Filled in by scripts/build-cli.mjs.
declare const BAMBIUI_VERSION: string;
declare const BAMBIUI_EXAMPLES: Record<string, string>;

try {
  run(process.argv.slice(2), { cwd: process.cwd(), version: BAMBIUI_VERSION, examples: BAMBIUI_EXAMPLES, print: line => console.log(line) });
} catch (error) {
  console.error(error instanceof CliError ? error.message : error);
  process.exitCode = 1;
}
