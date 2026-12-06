import type { Metadata } from "next";
import { PreviewLab } from "./preview-lab";

export const metadata: Metadata = {
  title: "Native preview architecture",
  description: "Internal architecture probes for bambiui native specimens.",
  robots: { index: false, follow: false },
};

export default function ArchitecturePreviewPage() {
  return <PreviewLab />;
}
