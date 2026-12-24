import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import ts from "typescript";
import { editFoundation } from "../app/studio/foundation/operations.ts";
import { parseFoundation } from "../app/studio/foundation/serialization.ts";
import { createWorkspace } from "../app/studio/workspace/document.ts";
import { workspaceStorageKey } from "../app/studio/workspace/session.ts";
import { withSourceBrowser } from "./source-browser-session.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const qa = await mkdtemp(join(tmpdir(), "bambiui-export-consumer-"));
const downloads = join(qa, "downloads");
const consumer = join(qa, "consumer");
const outDir = join(consumer, "out");
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
const families = ["accordion", "dialog", "radio-group", "switch"];
const foundation = editFoundation(createWorkspace().foundation, { kind: "set-color-override", mode: "dark", token: "primary", value: "#123456" });
const initial = createWorkspace();
const overrides = [
  { target: { library: "base-ui", component: "switch", part: "root", state: "checked", mode: "all", field: "background-color" }, value: { kind: "token", ref: "color.primary" } },
  { target: { library: "base-ui", component: "dialog", part: "popup", state: "base", mode: "dark", field: "border-radius" }, value: { kind: "literal", value: 31, unit: "px" } },
];
const authored = { ...initial, foundation, styles: { ...initial.styles, overrides } };
const button = label => `[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(label)})`;
const summary = label => `[...document.querySelectorAll('summary')].find(x=>x.textContent.trim()===${JSON.stringify(label)})`;
const activation = ({ send, evaluate, wait }) => {
  const press = async (key, windowsVirtualKeyCode) => {
    const params = { key, windowsVirtualKeyCode, ...(key === "Enter" ? { text: "\r" } : {}) };
    await send("Input.dispatchKeyEvent", { type: "keyDown", ...params });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...params });
  };
  return { press, async activate(expression, key = "Enter", code = 13) {
    await wait(`Boolean(${expression}) && !(${expression}).disabled`);
    await evaluate(`(${expression}).focus()`);
    await press(key, code);
  } };
};

try {
  await mkdir(downloads);
  await mkdir(consumer);
  await withSourceBrowser({ outDir: resolve(root, "out"), downloads }, async session => {
    const { send, evaluate, wait, origin, waitForDownload } = session;
    const { activate } = activation(session);
    await send("Browser.grantPermissions", { origin, permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.pathname==='/workspace') localStorage.setItem(${JSON.stringify(workspaceStorageKey)}, ${JSON.stringify(JSON.stringify(authored))});` });
    await send("Page.navigate", { url: origin + "/workspace" });
    await wait("location.pathname==='/workspace' && document.body?.innerText.includes('Design saved in this browser.')");
    await activate(summary("Standalone exports"));
    await wait(`Boolean(${button('Copy Foundation CSS')})`);
    const download = async (label, expected) => {
      await activate(button(`Download ${label}`));
      const file = await waitForDownload();
      assert.equal(file.suggestedFilename, expected);
      return readFile(join(downloads, expected), "utf8");
    };
    const foundations = await download("Foundation CSS", "bambiui-foundations.css");
    await activate(button("Copy Foundation CSS"));
    await wait("document.body?.innerText.includes('Copied bambiui-foundations.css.')");
    assert.equal(await evaluate("navigator.clipboard.readText()"), foundations);
    const json = await download("Foundation JSON", "bambiui-foundation.json");
    assert.deepEqual(parseFoundation(json), foundation);
    await writeFile(join(consumer, "bambiui-foundations.css"), foundations);
    for (const family of families) {
      const select = q('select:has(option[value="switch"])');
      const escaped = JSON.stringify(family);
      await evaluate(`(()=>{const s=${select};s.value=${escaped};s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      const name = `base-ui-${family}`;
      await wait(`document.body?.innerText.includes('${name}.tsx')`);
      const css = await download("Component CSS", `${name}.css`);
      const tsx = await download("Native TSX", `${name}.tsx`);
      const live = await evaluate(`(()=>{const stage=${q('#workspace-preview')}, view=stage.querySelector('[data-preview-instance]'); return { scope: view.dataset.previewInstance, css: stage.querySelector('[data-preview-structure]').textContent + view.querySelector('style').textContent };})()`);
      assert.equal(css, live.css.replaceAll(`data-bui-scope="${live.scope}"`, 'data-bui-scope="bambiui-example"'), `${family} exact preview/export CSS parity`);
      await writeFile(join(consumer, `${name}.css`), css);
      await writeFile(join(consumer, `${name}.tsx`), tsx);
      if (family === "switch") {
        await activate(q('[role="switch"][aria-label="Notifications"]'), " ", 32);
        const readOnly = `[...document.querySelectorAll('label')].find(x=>x.textContent.trim()==='Read-only notifications switch')?.querySelector('input')`;
        await activate(readOnly, " ", 32);
        await wait(`${q('[role="switch"][aria-label="Notifications"]')}?.hasAttribute('data-readonly')`);
        await activate(button("Dark"));
        await activate(button("Copy Native TSX"));
        await wait(`document.body?.innerText.includes('Copied ${name}.tsx.')`);
        assert.equal(await evaluate("navigator.clipboard.readText()"), tsx, "runtime state and current preview mode do not change example bytes");
        await activate(button("Copy Component CSS"));
        await wait(`document.body?.innerText.includes('Copied ${name}.css.')`);
        assert.equal(await evaluate("navigator.clipboard.readText()"), css, "runtime state does not change CSS bytes");
      }
    }
    // Explicit failure feedback keeps the selectable text and download available.
    await evaluate("Object.defineProperty(navigator.clipboard, 'writeText', { configurable: true, value: async () => { throw new Error('denied'); } })");
    await activate(button("Copy Native TSX"));
    await wait("document.body?.innerText.includes('Could not copy automatically.')");
    await activate(summary("View Native TSX"));
    assert.equal(await evaluate(`${q('[readonly]')}?.readOnly`), true);
    console.log("PASS copy, download, failure fallback, all four preview stylesheet comparisons and temporary-state exclusion");
  });

  // The consumer contains the browser-downloaded files and only React / React DOM / Base UI runtime dependencies.
  for (const pkg of ["react", "react-dom", "@base-ui/react", "@types/react", "@types/react-dom"]) {
    const link = join(consumer, "node_modules", pkg);
    await mkdir(dirname(link), { recursive: true });
    await symlink(join(root, "node_modules", pkg), link, "dir");
  }
  const entry = join(consumer, "main.tsx");
  const modules = families.map((family, i) => `import Example${i} from "./base-ui-${family}";`).join("\n");
  await writeFile(entry, `import { createRoot } from "react-dom/client";
import "./bambiui-foundations.css";
${modules}
const examples = [Example0, Example1, Example2, Example3];
createRoot(document.getElementById("root")!).render(<>{examples.map((Example, i) => <section key={i} data-family={i}><Example mode="dark" /><Example mode="light" /></section>)}</>);
`);
  const cssTypes = join(consumer, "assets.d.ts");
  await writeFile(cssTypes, 'declare module "*.css";\n');
  const options = { noEmit: true, strict: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true, noUncheckedSideEffectImports: true };
  const checks = ts.getPreEmitDiagnostics(ts.createProgram([entry, cssTypes], options));
  assert.deepEqual(checks.map(d => ts.flattenDiagnosticMessageText(d.messageText, "\n")), [], "All downloaded examples typecheck in an isolated consumer");
  await build({ absWorkingDir: consumer, entryPoints: [entry], bundle: true, outdir: outDir, jsx: "automatic", logLevel: "warning" });
  await writeFile(join(outDir, "index.html"), '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/main.css"></head><body><div id="root"></div><script src="/main.js"></script></body></html>');
  await withSourceBrowser({ outDir }, async session => {
    const { send, evaluate, wait, origin } = session;
    const { activate, press } = activation(session);
    await send("Page.navigate", { url: origin + "/" });
    await wait("document.querySelectorAll('[data-family]').length===4");
    const switchPart = mode => q(`[data-family="3"] [data-bui-mode="${mode}"][role="switch"][aria-label="Notifications"]`);
    const thumbLeft = `${switchPart('dark')}.querySelector('.bui-base-ui_switch_thumb').getBoundingClientRect().left`;
    const uncheckedLeft = await evaluate(thumbLeft);
    await activate(switchPart("dark"), " ", 32);
    await activate(switchPart("light"), " ", 32);
    await wait(`${switchPart('dark')}?.hasAttribute('data-checked') && getComputedStyle(${switchPart('dark')}).backgroundColor==='rgb(18, 52, 86)'`);
    assert.notEqual(await evaluate(`getComputedStyle(${switchPart('light')}).backgroundColor`), "rgb(18, 52, 86)");
    await wait(`${thumbLeft} > ${uncheckedLeft}`);
    await evaluate(`${switchPart('dark')}.dataset.buiScope='foreign-scope'`);
    assert.notEqual(await evaluate(`getComputedStyle(${switchPart('dark')}).backgroundColor`), "rgb(18, 52, 86)");
    await evaluate(`${switchPart('dark')}.dataset.buiScope='bambiui-example'`);
    const accordion = q('[data-family="0"] .bui-base-ui_accordion_trigger');
    await activate(accordion);
    await wait(`${accordion}?.getAttribute('aria-expanded')==='true'`);
    const currentRadio = q('[data-family="2"] [aria-label="Standard"][role="radio"]');
    const nextRadio = q('[data-family="2"] [aria-label="Express"][role="radio"]');
    await evaluate(`${currentRadio}.focus()`);
    await press("ArrowRight", 39);
    await wait(`${nextRadio}?.getAttribute('aria-checked')==='true'`);
    const trigger = q('[data-family="1"] .bui-base-ui_dialog_trigger[data-bui-mode="dark"]');
    const popup = q('[data-family="1"] .bui-base-ui_dialog_popup');
    await activate(trigger);
    await wait(`${popup}?.closest('.bui-structure-portal') && ${popup}?.contains(document.activeElement)`);
    assert.equal(await evaluate(`getComputedStyle(${popup}).borderRadius`), "31px");
    assert.equal(await evaluate(`${popup}.dataset.buiMode`), "dark");
    assert.equal(await evaluate(`${popup}.dataset.buiScope`), "bambiui-example");
    await press("Escape", 27);
    await wait(`!${popup} && document.activeElement===${trigger}`);
    console.log("PASS clean React consumer compiled and rendered four native examples in both modes; state, structure and focused portal verified");
  });
} finally { await rm(qa, { recursive: true, force: true }); }
