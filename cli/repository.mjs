/* For the tests of the CLI: a copy of this repository to build it from, with other components. */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { list } from "../app/token-studio/core.ts";

export const root = fileURLToPath(new URL("../", import.meta.url));
const folder = "app/token-studio/components";

/** A component that stands in for one that is not built yet. It is as long as a real one, and exports `Name` and `NameProps`. */
function standIn(id) {
  const name = id.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join("");
  return `import * as React from "react";\nimport { cx } from "./cx";\n\n/* Stands in for the component until it is built. ${"-".repeat(400)} */\nexport type ${name}Props = React.ComponentPropsWithoutRef<"div">;\nexport const ${name} = React.forwardRef<HTMLDivElement, ${name}Props>(function ${name}({ className, ...props }, ref) {\n  return <div ref={ref} className={cx("bui-${id}", className)} {...props} />;\n});\n`;
}

/** Copies what the CLI is built from into `copy`. `build(out)` bundles it, `path(name)` is a file of its components, and `without(ids)` and `complete()` change which families have one. */
export function repository(copy) {
  for (const path of ["cli", "app/token-studio", "scripts", "package.json"]) cpSync(join(root, path), join(copy, path), { recursive: true, filter: from => !from.endsWith("dist") });
  symlinkSync(join(root, "node_modules"), join(copy, "node_modules"), "junction"); // which needs no rights on Windows
  const path = name => join(copy, folder, name);
  return {
    path,
    build: out => { execFileSync(process.execPath, [join(copy, "scripts/build-cli.mjs"), out], { cwd: copy }); return readFileSync(out, "utf8"); },
    without: ids => ids.forEach(id => rmSync(path(`${id}.tsx`), { force: true })),
    complete: () => list.filter(({ id }) => !existsSync(path(`${id}.tsx`))).forEach(({ id }) => writeFileSync(path(`${id}.tsx`), standIn(id))),
  };
}
