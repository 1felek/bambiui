import { FoundationValidationError, validateFoundation, type FoundationDocument } from "./schema.ts";

export const maxFoundationJsonLength = 8192;

export function serializeFoundation(foundation: FoundationDocument): string {
  return JSON.stringify(validateFoundation(foundation));
}

export function parseFoundation(json: string): FoundationDocument {
  return validateFoundation(parseUniqueJson(json, maxFoundationJsonLength, reason => new FoundationValidationError("foundation JSON", reason)));
}

export function parseUniqueJson(json: string, limit: number, error: (reason: string) => Error): unknown {
  if (typeof json !== "string" || json.length > limit) {
    throw error(`expected a string of at most ${limit} code units`);
  }
  let input: unknown;
  try { input = JSON.parse(json); } catch {
    throw error("invalid JSON syntax");
  }
  // JSON.parse silently keeps the last duplicate. Scan the syntax-checked text,
  // skipping complete string values so braces or colons in strings cannot affect the stack.
  const objects: Set<string>[] = [];
  for (const [token, key] of json.matchAll(/("(?:[^"\\]|\\[^])*?")\s*(?=:)|"(?:[^"\\]|\\[^])*?"|[{}]/g)) {
    if (token === "{") objects.push(new Set());
    else if (token === "}") objects.pop();
    else if (key) {
      const name: string = JSON.parse(key);
      const keys = objects[objects.length - 1];
      if (keys.has(name)) throw error(`duplicate field ${JSON.stringify(name)}`);
      keys.add(name);
    }
  }
  return input;
}
