import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { installParityLoader } from "../page-document/parity-loader.mjs";

test("staged Studio recovery entry is a native same-origin keyboard-reachable link", async () => {
  const next = registerHooks({ resolve(specifier, context, resolve) { return resolve(specifier === "next/link" ? "next/link.js" : specifier, context); } });
  const loader = installParityLoader();
  try {
    const { StudioRecoveryLink } = await import("./studio-recovery-link.tsx");
    const html = renderToStaticMarkup(createElement(StudioRecoveryLink));
    assert.match(html, /^<a href="\/pages">Recover legacy local data<\/a>$/);
  } finally {
    loader.cleanup();
    next.deregister();
  }
});
