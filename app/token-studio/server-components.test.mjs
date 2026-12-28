/*
 * The component sources in a server page of Next.js: which of them need "use client", and what the browser is sent.
 * A file of its own, because React 18 has no server components: this always runs with the React inside the installed Next.js.
 */
import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { build, transform } from "esbuild";
import { families, here, root, sources } from "./component-families.mjs";

const directive = /^"use client";\n/, vendored = realpathSync(join(root, "node_modules/next/dist/compiled"));
/**
 * These component texts in a server page, as Next.js builds one: with its own React for server components, and a reference in place of each module that says "use client".
 * `clients` are the modules of that kind in Base UI that a file imports itself, not through a sibling, `load()` gives its exports, and `send` renders an element: the `text` for the browser and the client modules it `loads`, or an error.
 */
async function server(texts) {
  const flight = join(vendored, "react-server-dom-webpack/server.node.js"), names = Object.keys(texts);
  const own = { react: "react/react.react-server.js", "react/jsx-runtime": "react/jsx-runtime.react-server.js", "react-dom": "react-dom/react-dom.react-server.js" };
  const result = await build({
    stdin: { resolveDir: here, contents: `exports.React = require("react"); exports.flight = require(${JSON.stringify(flight)}); exports.files = { ${names.map(name => `${JSON.stringify(name)}: () => require(${JSON.stringify(`text:${name}`)})`).join(", ")} };` },
    bundle: true, write: false, metafile: true, absWorkingDir: root, format: "cjs", platform: "node", conditions: ["react-server"], mainFields: ["module", "main"], jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error",
    plugins: [{ name: "server", setup(b) {
      b.onResolve({ filter: /^(next\/dist\/compiled\/)?react(-dom|\/jsx-runtime)?$/ }, ({ path }) => ({ path: join(vendored, own[path.replace("next/dist/compiled/", "")]) }));
      b.onResolve({ filter: /^text:/ }, ({ path }) => ({ path: path.slice(5), namespace: "text" }));
      const load = async (text, path, resolveDir) => {
        if (!/^\s*(["'])use client\1/.test(text)) return { contents: text, resolveDir, loader: /\.tsx?$/.test(path) || resolveDir === join(here, "components") ? "tsx" : "js" };
        const names = [.../__export\(\w+, \{([^]*?)\n\}\);/.exec((await transform(text, { loader: "tsx", format: "cjs" })).code)[1].matchAll(/^\s+(\w+): \(\) =>/gm)].map(([, name]) => name);
        return { resolveDir, loader: "js", contents: `import { registerClientReference as reference } from ${JSON.stringify(flight)};\n${names.map((name, i) => `const e${i} = reference(() => { throw new Error("${name} was called on the server"); }, ${JSON.stringify(path)}, "${name}"); export { e${i} as ${name} };`).join("\n")}` };
      };
      b.onLoad({ filter: /.*/, namespace: "text" }, ({ path }) => load(texts[path], path, join(here, "components")));
      b.onLoad({ filter: /[\\/](components|@base-ui)[\\/].*\.(tsx?|mjs)$/ }, ({ path }) => load(readFileSync(path, "utf8"), path, dirname(path)));
    } }],
  });
  const built = { exports: {} }, { inputs } = result.metafile;
  new Function("require", "module", "exports", result.outputFiles[0].text)(createRequire(import.meta.url), built, built.exports);
  const { React, flight: { renderToReadableStream }, files } = built.exports;
  const clients = (input, seen = new Set()) => {
    if (seen.has(input) || !inputs[input]) return [];
    seen.add(input);
    if (input.includes("/@base-ui/react/") && inputs[input].imports.some(({ path }) => path.includes("react-server-dom-webpack"))) return [input];
    return input.startsWith("app/") ? [] : inputs[input].imports.flatMap(({ path }) => clients(path, seen));
  };
  return {
    React, load: name => files[name](), clients: name => clients(`text:${name}`),
    send: async element => {
      const errors = [], loads = new Set(), manifest = new Proxy({}, { get: (_, id) => { loads.add(id); return { id, name: "*", chunks: [] }; } });
      const text = await new Response(renderToReadableStream(element, manifest, { onError: error => { errors.push(error); } })).text();
      if (errors.length) throw errors[0];
      return { text, loads: [...loads] };
    },
  };
}

/** Why these files cannot do without "use client", by name; null where one can. `parts` names what to render, with props. */
async function reasons(files) {
  const on = await server(Object.fromEntries(Object.entries(files).map(([name, { text }]) => [name, text.replace(directive, "")])));
  return Object.fromEntries(await Promise.all(Object.entries(files).map(async ([name, { text, parts }]) => {
    const { code } = await transform(text, { loader: "tsx", format: "cjs", jsx: "automatic" }), missing = [...code.matchAll(/\b(?:React|import_react)\.(\w+)/g)].map(([, used]) => used).filter(used => used !== "default" && !(used in on.React));
    if (missing.length) return [name, `React has no ${missing[0]} on the server`];
    if (on.clients(name).length) return [name, `imports ${on.clients(name)[0].replace(/^.*node_modules\//, "")}`];
    try { for (const [part, more] of parts) await on.send(on.React.createElement(on.load(name)[part], more)); } catch (error) { return [name, error.message]; }
    return [name, null];
  })));
}

test("server: each file has \"use client\" exactly when it cannot do without, and a server page renders it", async () => {
  // Each part plain, and with all its own props, since a handler may be there only with one of them.
  const shown = parts => Object.entries(parts).flatMap(([name, [, tag, { props, looks, render, native } = {}]]) => [[name, props], [name, { ...props, ...looks }], ...(render ?? !native ? [[name, { ...props, ...looks, render: { $$typeof: Symbol.for("react.transitional.element"), type: tag, key: null, ref: null, props: {} } }]] : [])]);
  const why = await reasons(Object.fromEntries(Object.entries(families).map(([id, { parts }]) => [id, { text: sources[`${id}.tsx`], parts: shown(parts) }])));
  for (const [id, { client = true }] of Object.entries(families)) assert.equal(why[id] !== null, client, `${id}: ${why[id] ?? "nothing in it needs the browser"}`);
  for (const [id, { parts, client = true }] of Object.entries(families)) if (!client) for (const [name, [, , { props = {}, looks = {} } = {}]] of Object.entries(parts)) {
    const own = new RegExp(`function ${name}\\(\\s*\\{([^}]*)\\}`).exec(sources[`${id}.tsx`])[1].split(",").map(one => /^\s*(\w*)/.exec(one)[1]).filter(one => one && !["className", "children", "render"].includes(one));
    assert.deepEqual(own.sort(), Object.keys({ ...props, ...looks }).filter(one => !one.includes("-")).sort(), `${name}: its row has all its own props, so that they were rendered too`);
  }
  const on = await server(Object.fromEntries(Object.keys(families).map(id => [id, sources[`${id}.tsx`]])));
  for (const [id, { parts, client = true }] of Object.entries(families)) for (const [name, [own, , { via } = {}]] of Object.entries(parts)) {
    const { text, loads } = await on.send(on.React.createElement(on.load(id)[name], { "data-own": "yes" }, "Text"));
    assert.deepEqual(loads.map(load => load.replace(/^.*[\\/]components[\\/](.*)\.tsx#/, "$1#")), client ? [`${id}#${name}`] : via ? [via] : [], `${name}: the code that the browser is told to load`);
    if (!via) assert.equal(text.includes(`"className":"${own}"`), !client, name);
  }
});

test("server: the check finds a hook, context, a handler and a part of Base UI, and leaves native markup alone", async () => {
  const file = (body, head = "") => ({ parts: [["A"]], text: `import * as React from "react";\n${head}\nexport const A = React.forwardRef<HTMLElement, { onUse?: () => void; render?: React.ReactElement; children?: React.ReactNode }>(function A(props, ref) {\n  ${body}\n});\n` });
  const why = await reasons({
    "a state": file("const [on] = React.useState(false); return <i hidden={on} />;"),
    "a hook by its name": file("useEffect(() => {}); return <i />;", 'import { useEffect } from "react";'),
    "a hook that only some props reach": file("if (props.onUse) React.useRef(null); return <i />;"),
    "a context": file("return <Own.Provider value={1}><i /></Own.Provider>;", "const Own = React.createContext(0);"),
    "a handler": file("return <i onClick={() => {}} />;"),
    "a part of Base UI": file("return <Base />;", 'import { Button as Base } from "@base-ui/react/button";'),
    "a part of Base UI that it only passes on": file("return <i />;", 'import { Menu as Base } from "@base-ui/react/menu";\nexport const Root = Base.Root;'),
    "native markup": file("return <i>{props.children}</i>;"),
    "native markup with render": file('return useRender({ defaultTagName: "i", render: props.render, ref });', 'import { useRender } from "@base-ui/react/use-render";'),
    "a sibling that has the directive": file("return <Button />;", 'import { Button } from "./button";'),
  });
  assert.deepEqual(Object.entries(why).filter(([, reason]) => !reason).map(([name]) => name), ["native markup", "native markup with render", "a sibling that has the directive"], JSON.stringify(why, null, 2));
  assert.match(why["a handler"], /Event handlers|Functions cannot/);
});
