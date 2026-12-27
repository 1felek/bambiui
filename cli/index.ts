import { inspect } from "node:util";
import { mcp } from "./mcp.ts";
import { CliError, printable, systemError } from "./files.ts";
import { run } from "./run.ts";

// Filled in by scripts/build-cli.mjs.
declare const BAMBIUI_VERSION: string;
declare const BAMBIUI_TESTED: Record<string, string>;
declare const BAMBIUI_SOURCES: Record<string, string>;
declare const BAMBIUI_SHOWCASES: Record<string, string>;

const args = process.argv.slice(2), context = { cwd: process.cwd(), version: BAMBIUI_VERSION, sources: BAMBIUI_SOURCES, showcases: BAMBIUI_SHOWCASES, tested: BAMBIUI_TESTED };
try {
  // As the only thing on its output, the protocol must not be mixed with anything `run` prints.
  if (args[0] === "mcp" && !args.some(arg => arg === "--help" || arg === "-h")) await mcp(args.slice(1), context);
  else await run(args[0] === "mcp" ? ["--help"] : args, { ...context, print: line => console.log(printable(line)) });
} catch (error) {
  console.error(printable(error instanceof CliError ? error.message : systemError(error) ?? inspect(error)));
  process.exitCode = 1;
}
