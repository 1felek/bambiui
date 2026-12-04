import type { SystemCollection } from "../systems.ts";
import { parseDesignSystem } from "../tokens.ts";
import { LEGACY_SYSTEM_KEY, LEGACY_SYSTEMS_KEY } from "./legacy-keys.ts";

export type LegacySystemRead =
  | { kind: "missing" }
  | { kind: "blocked" }
  | { kind: "available"; source: "collection" | "singleton"; collection: SystemCollection };

/** Read a validated, detached view. Unsupported records remain available as raw recovery only. */
export function readLegacySystems(storage: Pick<Storage, "getItem">): LegacySystemRead {
  try {
    const raw = storage.getItem(LEGACY_SYSTEMS_KEY);
    if (!raw) {
      const legacy = storage.getItem(LEGACY_SYSTEM_KEY);
      if (!legacy) return { kind: "missing" };
      const system = parseDesignSystem(legacy);
      return { kind: "available", source: "singleton", collection: { version: 1, activeId: "original", systems: [{ id: "original", system }] } };
    }
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return { kind: "blocked" };
    const data = value as Partial<SystemCollection>;
    if (data.version !== 1 || typeof data.activeId !== "string" || !Array.isArray(data.systems) || !data.systems.length) return { kind: "blocked" };
    const ids = new Set<string>();
    const systems = data.systems.map((entry) => {
      if (!entry || typeof entry.id !== "string" || !entry.id || ids.has(entry.id)) throw new Error("Invalid system ID");
      ids.add(entry.id);
      return { id: entry.id, system: parseDesignSystem(JSON.stringify(entry.system)) };
    });
    if (!ids.has(data.activeId)) return { kind: "blocked" };
    return { kind: "available", source: "collection", collection: { version: 1, activeId: data.activeId, systems } };
  } catch {
    return { kind: "blocked" };
  }
}
