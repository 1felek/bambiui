import { readFileSync, writeFileSync } from "node:fs";
import { buildCatalog, catalogFiles } from "./pipeline.mjs";

const destination = new URL("../../app/studio/catalog/generated/", import.meta.url);

export function checkCatalogFiles(expected, read) {
  return Object.keys(expected).filter(name => {
    try { return read(name) !== expected[name]; }
    catch (error) { if (error.code !== "ENOENT") throw error; return true; }
  });
}

export function runCatalogCommand(mode) {
  if (mode !== "--write" && mode !== "--check") throw new Error("Expected --write or --check");
  const catalog = buildCatalog();
  const files = catalogFiles(catalog);
  if (mode === "--write") {
    for (const [name, content] of Object.entries(files)) writeFileSync(new URL(name, destination), content);
  } else {
    const drift = checkCatalogFiles(files, name => readFileSync(new URL(name, destination), "utf8"));
    if (drift.length) throw new Error(`Missing or stale catalog output: ${drift.join(", ")}. Run pnpm catalog:generate and review the diff.`);
  }
  for (const { id, version, totals: t } of catalog.inventory.libraries) {
    console.log(`${id}@${version}: ${t.inventoried} inventoried (${t.eligible} eligible, ${t.excluded} exclusions), ${t.coverage.discovered} discovered, ${t.coverage["metadata-verified"]} metadata-verified, ${t.coverage["preview-ready"]} preview-ready, ${t.coverage["fully-accepted"]} fully accepted`);
  }
  console.log(mode === "--write" ? "Wrote catalog artifacts." : "Catalog artifacts match pinned extraction and reviewed inputs.");
}
