export type RoadmapColumn = "new" | "planned" | "progress" | "completed";
export type RoadmapItem = { id: string; title: string; detail: string; column: RoadmapColumn; kind: "feature" | "bug"; local?: boolean; created?: string };

export const roadmapColumns: { key: RoadmapColumn; label: string; hint: string }[] = [
  { key: "new", label: "New", hint: "Browser-only suggestions, not sent to the team" },
  { key: "planned", label: "Planned", hint: "Planned work, not available yet" },
  { key: "progress", label: "In progress", hint: "Being built now" },
  { key: "completed", label: "Completed", hint: "Completed milestones" },
];

/** Curated from docs/roadmap.md; keep in step when the product roadmap changes. */
export const curatedRoadmap: RoadmapItem[] = [
  { id: "product-contract", column: "completed", kind: "feature", title: "Headless styling direction", detail: "Defined the product scope: foundations and styles for existing headless libraries, not a new component API." },
  { id: "product-reset", column: "completed", kind: "feature", title: "Product reset", detail: "Retire legacy component and authoring tools while keeping saved browser data recoverable." },
  { id: "foundation-engine", column: "completed", kind: "feature", title: "Independent foundations", detail: "Shared Color, Spacing, Shape and Typography foundations are independent of adapters." },
  { id: "style-engine", column: "progress", kind: "feature", title: "Generic style engine", detail: "Build shared style resolution and verified library metadata before implementing the full catalogs." },
  { id: "native-pilots", column: "planned", kind: "feature", title: "Catalog and native preview engine", detail: "Generate and verify library catalogs; use native Switch, Accordion and Dialog to prove shared architecture." },
  { id: "styling-export", column: "planned", kind: "feature", title: "Generic Studio and export", detail: "Derive editing controls and exports from metadata, using native component previews." },
  { id: "full-catalog", column: "planned", kind: "feature", title: "Complete stable catalogs", detail: "Verify all eligible stable visual components in the pinned Base UI and Radix Primitives versions." },
];

export const SUBMISSIONS_KEY = "bambiui.roadmap-submissions.v1";
const maxItems = 50;

/** Preview only: submissions live in this browser and are never sent anywhere. */
export function parseSubmissions(text: string | null): RoadmapItem[] {
  if (!text) return [];
  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is RoadmapItem => !!item && typeof item === "object"
      && typeof item.id === "string" && typeof item.title === "string" && typeof item.detail === "string"
      && (item.kind === "feature" || item.kind === "bug") && item.title.trim().length > 0 && item.title.length <= 120 && item.detail.length <= 1000)
      .slice(0, maxItems).map(item => ({ ...item, column: "new" as const, local: true }));
  } catch { return []; }
}

export function validateSubmission(title: string, detail: string): string | null {
  if (!title.trim()) return "Add a short title.";
  if (title.trim().length > 120) return "Keep the title under 120 characters.";
  if (detail.length > 1000) return "Keep details under 1000 characters.";
  return null;
}
