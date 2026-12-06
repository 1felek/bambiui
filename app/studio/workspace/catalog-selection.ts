type Inventory = Readonly<{ libraries: readonly {
  id: string;
  entries: readonly { id: string; classification: string; coverage: string | null; import: { name: string } | null; docs: string | null }[];
}[] }>;
type Preview = Readonly<{ library: string; id: string; name: string }>;

export function workspaceCatalog(inventory: Inventory, previews: readonly Preview[], library: string) {
  const ready = new Map(previews.filter(entry => entry.library === library).map(entry => [entry.id, entry]));
  return (inventory.libraries.find(entry => entry.id === library)?.entries ?? [])
    .filter(entry => entry.classification === "eligible")
    .map(entry => {
      const preview = ready.get(entry.id);
      return {
        id: entry.id,
        name: preview?.name ?? entry.import?.name ?? entry.id,
        docs: entry.docs,
        coverage: entry.coverage,
        available: Boolean(preview) && (entry.coverage === "preview-ready" || entry.coverage === "fully-accepted"),
      };
    });
}
