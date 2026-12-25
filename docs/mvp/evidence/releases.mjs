// The published CLI packages against this repository. Downloads three public tarballs from the npm registry.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, symlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { checkout, folder, root, section } from "./lib.mjs";

const releases = { "0.3.0": "aafa9d41", "0.4.0": "998922a9", "0.5.0": "c9c62a5d" };
const hash = text => createHash("sha256").update(text).digest("hex").slice(0, 12);
const withoutPathComments = text => text.replace(/^\/\/ .*\.tsx?$/gm, "");

await section("published bundles", async () => {
  for (const [release, commit] of Object.entries(releases)) {
    const response = await fetch(`https://registry.npmjs.org/bambiui/-/bambiui-${release}.tgz`);
    const unpacked = folder();
    execFileSync("tar", ["-xz", "-C", unpacked], { input: Buffer.from(await response.arrayBuffer()) });
    const published = readFileSync(join(unpacked, "package/dist/bambiui.mjs"), "utf8");
    // `npm publish` builds in cli/. The folder decides the path comments in the bundle.
    const source = checkout(commit), built = {};
    symlinkSync(join(root, "node_modules"), join(source, "node_modules"));
    for (const cwd of ["cli", "."]) {
      execFileSync(process.execPath, [join(source, "scripts/build-cli.mjs")], { cwd: join(source, cwd) });
      built[cwd] = readFileSync(join(source, "cli/dist/bambiui.mjs"), "utf8");
    }
    console.log(`${release} from ${commit}: sha256 ${hash(published)}, equal when built in cli/: ${built.cli === published}, in the root: ${built["."] === published}, without path comments: ${withoutPathComments(built["."]) === withoutPathComments(published)}`);
  }
});

await section("files in the bundle", async () => {
  const { build } = createRequire(join(root, "package.json"))("esbuild");
  const { metafile } = await build({ entryPoints: [join(root, "cli/index.ts")], absWorkingDir: root, bundle: true, platform: "node", format: "esm", write: false, metafile: true, logLevel: "silent" });
  console.log(Object.keys(metafile.inputs).map(path => path).sort().join("\n"));
  console.log("plus the text of every file in app/token-studio/examples/");
});
