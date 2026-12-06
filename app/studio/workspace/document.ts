import { createFoundation, validateFoundation, type FoundationDocument } from "../foundation/schema.ts";
import { parseUniqueJson } from "../foundation/serialization.ts";
import type { NativeMetadata } from "../style/metadata.ts";
import { createStyleOverrides, validateStyleOverrides, type StyleOverrideDocument } from "../style/overrides.ts";
import { fail, record } from "../style/validation.ts";

const format = "bambiui.workspace";
export const maxWorkspaceJsonLength = 4 * 1024 * 1024;
export type WorkspaceDocument = Readonly<{
  format: typeof format;
  version: 1;
  foundation: FoundationDocument;
  styles: StyleOverrideDocument;
}>;

export function createWorkspace(): WorkspaceDocument {
  return { format, version: 1, foundation: createFoundation(), styles: createStyleOverrides() };
}

// The caller supplies validated metadata restricted to the libraries supported by its product.
export function workspaceCodec(metadata: NativeMetadata) {
  function validate(input: unknown): WorkspaceDocument {
    const value = record(input, "workspace", ["format", "version", "foundation", "styles"]);
    if (value.format !== format) fail("workspace.format", `expected ${format}`);
    if (value.version !== 1) fail("workspace.version", "unsupported workspace version; expected 1");
    return { format, version: 1, foundation: validateFoundation(value.foundation), styles: validateStyleOverrides(metadata, value.styles) };
  }
  return {
    validate,
    parse: (json: string) => validate(parseUniqueJson(json, maxWorkspaceJsonLength, reason => new Error(`workspace JSON: ${reason}`))),
    serialize(input: WorkspaceDocument) {
      const json = JSON.stringify(validate(input));
      if (json.length > maxWorkspaceJsonLength) fail("workspace JSON", "workspace exceeds the size limit");
      return json;
    },
  };
}
