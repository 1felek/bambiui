// What the built CLI does to files: links, colliding paths, failed writes, parallel runs, messages.
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bin, cli, load, oneLine, project, readJson, section, sleep } from "./lib.mjs";

const { list } = await load("app/token-studio/core.ts");
const show = (label, { exit, text }, more = "") => console.log(`${label}: exit ${exit} | ${oneLine(text.split("\n\n")[0])}${more && ` | ${more}`}`);
const config = dir => join(dir, "bambiui.json"), css = dir => join(dir, "src/bambiui.css");
const edit = (dir, change) => { const design = readJson(config(dir)); change(design); writeFileSync(config(dir), JSON.stringify(design)); };
const fresh = dependencies => { const made = project(dependencies); cli(made.dir, "init"); return made; };

await section("BF-04 links out of the project", () => {
  const source = project();
  cli(source.dir, "init", "--css", "src/theme.css");
  const dangling = project();
  writeFileSync(config(dangling.dir), readFileSync(config(source.dir)));
  symlinkSync("../../outside/new.css", join(dangling.dir, "src/theme.css"));
  show("update, CSS path is a dangling link", cli(dangling.dir, "update"), `outside: ${readdirSync(dangling.outside)}`);

  const linked = fresh();
  symlinkSync("../outside", join(linked.dir, "components"));
  show("add, components folder is a link", cli(linked.dir, "add", "button", "--components", "components"), `outside: ${readdirSync(linked.outside)}`);

  const design = project();
  symlinkSync("../outside/design.json", config(design.dir));
  show("init, bambiui.json is a dangling link", cli(design.dir, "init"), `outside: ${readdirSync(design.outside)}`);

  const foreign = project();
  writeFileSync(join(foreign.outside, "own.css"), "own");
  symlinkSync("../../outside/own.css", css(foreign.dir));
  show("init, link to an existing foreign file", cli(foreign.dir, "init"), `kept: ${readFileSync(join(foreign.outside, "own.css"), "utf8") === "own"}`);
});

await section("BF-05 colliding outputs", () => {
  for (const paths of [["--css", "Theme.css", "--tailwind", "theme.css"], ["--css", "bambiui.json"]]) {
    const { dir } = project();
    show(paths.join(" "), cli(dir, "init", ...paths), `files: ${readdirSync(dir)}`);
  }
  const { dir } = project();
  show("--css package.json", cli(dir, "init", "--css", "package.json"));
  cli(dir, "init", "--css", "package.json", "--overwrite");
  console.log(`with --overwrite, package.json starts with: ${readFileSync(join(dir, "package.json"), "utf8").slice(0, 24)}`);
});

await section("BF-06 failed writes", () => {
  const { dir } = fresh(), before = readFileSync(css(dir), "utf8"), next = readJson(config(dir));
  next.components = { button: { height: 60 } };
  writeFileSync(join(dir, "next.json"), JSON.stringify(next));
  chmodSync(config(dir), 0o444);
  const { exit } = cli(dir, "update", "next.json");
  console.log(`update with a read-only bambiui.json: exit ${exit} | CSS changed: ${readFileSync(css(dir), "utf8") !== before} | configuration changed: ${Boolean(readJson(config(dir)).components.button)}`);
  chmodSync(config(dir), 0o644);
  console.log(`plain update afterwards: exit ${cli(dir, "update").exit} | old CSS is back: ${readFileSync(css(dir), "utf8") === before}`);

  // A file size limit stands in for a full disk. The new design changes only components the project leaves out, so the CSS
  // stays the same and bambiui.json is the one file written.
  const full = fresh();
  edit(full.dir, design => { design.include = ["separator"]; });
  cli(full.dir, "update");
  const old = readFileSync(config(full.dir)).length, large = readJson(config(full.dir));
  large.components = Object.fromEntries(list.filter(({ id }) => id !== "separator")
    .map(({ id, tokens }) => [id, Object.fromEntries(tokens.filter(token => token.type === "size").map(token => [token.key, token.def === token.max ? token.min : token.max]))]));
  writeFileSync(join(full.dir, "large.json"), JSON.stringify(large));
  const { status } = spawnSync("/bin/sh", ["-c", `trap '' XFSZ; ulimit -f 4; "$0" "$1" update large.json`, process.execPath, bin], { cwd: full.dir, encoding: "utf8" });
  console.log(`update with a file size limit: exit ${status} | bambiui.json ${old} -> ${readFileSync(config(full.dir)).length} bytes`);
  show("plain update afterwards", cli(full.dir, "update"));
  show("init afterwards", cli(full.dir, "init"));
});

await section("BF-07 parallel runs", async () => {
  const add = (dir, name) => new Promise(done => spawn(process.execPath, [bin, "add", name], { cwd: dir, stdio: "ignore" }).on("exit", done));
  for (const gap of [0, 20]) {
    let succeeded = 0, lost = 0;
    for (let trial = 0; trial < 20; trial++) {
      const { dir } = fresh();
      edit(dir, design => { design.include = ["badge"]; });
      cli(dir, "update");
      const first = add(dir, "button");
      if (gap) await sleep(gap);
      const exits = await Promise.all([first, add(dir, "dialog")]), { include } = readJson(config(dir));
      if (exits.every(exit => exit === 0)) succeeded++;
      if (!include.includes("button") || !include.includes("dialog")) lost++;
    }
    console.log(`two "add" runs, ${gap} ms apart: both exit 0 in ${succeeded} of 20, one change lost in ${lost}`);
  }
});

await section("BF-08 unknown fields in bambiui.json", () => {
  const { dir } = fresh();
  edit(dir, design => { Object.assign(design, { $schema: "x", notes: "mine" }); design.output.fonts = "src/fonts.css"; });
  const { exit } = cli(dir, "update"), after = readJson(config(dir));
  console.log(`update: exit ${exit} | left of $schema, notes, output.fonts: ${[after.$schema, after.notes, after.output.fonts].filter(Boolean).length} of 3`);
});

await section("BF-09 library versions", () => {
  const { dir } = fresh({ "@base-ui/react": "1.0.0", "@tanstack/react-table": "8.21.3" });
  const added = cli(dir, "add", "table", "combobox");
  console.log(`add with Base UI 1.0.0 and TanStack Table 8: exit ${added.exit} | mentions a version: ${/\d+\.\d+/.test(added.text)}`);
  console.log(`printed for a new project: ${/npm install.*/.exec(cli(project().dir, "init").text)[0]}`);
});

await section("BF-36 control characters", () => {
  const { dir } = fresh();
  edit(dir, design => { design.components = { "x\u001b[2J": { a: 1 } }; });
  const { exit, text } = cli(dir, "update");
  console.log(`a component name with an escape sequence: exit ${exit} | raw escape byte printed: ${text.includes("\u001b")}`);
});

await section("BF-38 file system errors", () => {
  const { dir } = fresh();
  writeFileSync(join(dir, "next.json"), JSON.stringify({ ...readJson(config(dir)), components: { button: { height: 60 } } }));
  chmodSync(config(dir), 0o444);
  const dry = cli(dir, "update", "next.json", "--dry-run"), real = cli(dir, "update", "next.json");
  console.log(`read-only bambiui.json: --dry-run exit ${dry.exit}, real run exit ${real.exit} | stack trace: ${/\n\s+at /.test(real.text)}`);
});

await section("BF-39 Tailwind detection", () => {
  for (const range of ["^4.1.0", "catalog:", "latest"]) {
    const { dir } = project({ tailwindcss: range });
    cli(dir, "init");
    console.log(`tailwindcss "${range}": theme written: ${existsSync(join(dir, "src/bambiui.tailwind.css")) || Boolean(readJson(config(dir)).output.tailwind)}`);
  }
});

await section("BF-40 line endings", () => {
  const { dir } = fresh(), file = join(dir, "src/components/bui/button.tsx");
  cli(dir, "add", "button");
  writeFileSync(file, readFileSync(file, "utf8").replaceAll("\n", "\r\n"));
  show("add button dialog, button.tsx unedited but with CRLF", cli(dir, "add", "button", "dialog"));
});
