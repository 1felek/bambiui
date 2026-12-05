export class StyleValidationError extends TypeError {
  constructor(path: string, reason: string) {
    super(`${path}: ${reason}`);
    this.name = "StyleValidationError";
  }
}

export function fail(path: string, reason: string): never {
  throw new StyleValidationError(path, reason);
}

export function record(input: unknown, path: string, allowed: readonly string[]): Record<string, unknown> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) fail(path, "expected a JSON object");
  const proto = Object.getPrototypeOf(input);
  if (proto !== Object.prototype && proto !== null) fail(path, "expected a plain object");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== "string" || !allowed.includes(key)) fail(path, "unknown field");
    const property = Object.getOwnPropertyDescriptor(input, key);
    if (!property?.enumerable || !Object.hasOwn(property, "value")) fail(`${path}.${key}`, "expected a data field");
    out[key] = property.value;
  }
  return out;
}

export function list<T>(input: unknown, path: string, max: number, read: (value: unknown, path: string) => T): T[] {
  if (!Array.isArray(input) || input.length > max) fail(path, `expected an array with at most ${max} entries`);
  if (Reflect.ownKeys(input).length !== input.length + 1) fail(path, "expected a dense JSON array");
  return Array.from({ length: input.length }, (_, i) => {
    const property = Object.getOwnPropertyDescriptor(input, i);
    if (!property?.enumerable || !Object.hasOwn(property, "value")) fail(`${path}[${i}]`, "expected an array item");
    return read(property.value, `${path}[${i}]`);
  });
}

export function oneOf<const T extends readonly (string | boolean)[]>(value: unknown, choices: T, path: string): T[number] {
  if (!choices.some(choice => choice === value)) fail(path, `expected one of ${choices.join(", ")}`);
  return value as T[number];
}

export function match(value: unknown, pattern: RegExp, path: string): string {
  if (typeof value !== "string" || value.length > 256 || !pattern.test(value)) fail(path, "invalid string");
  return value;
}

export const id = (value: unknown, path: string) => match(value, /^[a-z][a-z0-9-]{0,47}$/, path);
export function text(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length > 256 || !value.trim() || [...value].some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) fail(path, "expected bounded text without control characters");
  return value;
}
export const identifier = (value: unknown, path: string) => match(value, /^[A-Za-z_$][A-Za-z0-9_$]*$/, path);
export const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

export function unique<T>(items: readonly T[], key: (item: T) => string, path: string): void {
  const seen = new Set<string>();
  for (const item of items) {
    const value = key(item);
    if (seen.has(value)) fail(path, `duplicate ${value}`);
    seen.add(value);
  }
}

export function freeze<T>(data: T): T {
  if (data && typeof data === "object") {
    for (const value of Object.values(data)) freeze(value);
    Object.freeze(data);
  }
  return data;
}
