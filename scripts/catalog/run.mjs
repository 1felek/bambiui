import { runCatalogCommand } from "./generate.mjs";

try {
  if (process.argv.length !== 3) throw new Error("Expected a single --write or --check argument");
  runCatalogCommand(process.argv[2]);
} catch (error) {
  console.error(`Catalog: ${error.message}`);
  process.exitCode = 1;
}
