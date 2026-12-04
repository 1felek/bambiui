export const foundationIds = ["colors", "typography", "spacing"] as const;
export type FoundationId = (typeof foundationIds)[number];
export const isFoundation = (value: string): value is FoundationId => (foundationIds as readonly string[]).includes(value);
export const foundationLabels: Record<FoundationId, string> = { colors: "Colors", typography: "Typography", spacing: "Shape & spacing" };
