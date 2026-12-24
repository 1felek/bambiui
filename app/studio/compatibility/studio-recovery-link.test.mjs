import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StudioRecoveryLink } from "./studio-recovery-link.ts";

test("Studio recovery entry is a native same-origin keyboard-reachable link", () => {
  assert.equal(renderToStaticMarkup(createElement(StudioRecoveryLink)), '<a href="/examples/page-editor">Recover legacy local data</a>');
});
