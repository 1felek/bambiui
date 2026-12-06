import type { Metadata } from "next";
import inventory from "../../studio/catalog/generated/inventory.json";
import descriptors from "../../studio/catalog/generated/metadata.json";
import { Workspace } from "../../studio/workspace/workspace";

export const metadata: Metadata = {
  title: "Base UI Studio — bambiui",
  description: "Edit a shared foundation and preview native Base UI components in a local-first workspace.",
};

export default function StudioPage() {
  const isBaseUi = ({ id }: { id: string }) => id === "base-ui";
  return <Workspace descriptors={{ ...descriptors, libraries: descriptors.libraries.filter(isBaseUi) }} inventory={{ libraries: inventory.libraries.filter(isBaseUi).map(library => ({
    id: library.id,
    entries: library.entries.map(({ id, classification, coverage, docs, import: nativeImport }) => ({
      id, classification, coverage, docs, import: nativeImport ? { name: nativeImport.name } : null,
    })),
  })) }} />;
}
