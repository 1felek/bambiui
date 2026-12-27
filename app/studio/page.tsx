import type { Metadata } from "next";
import { geist } from "../fonts/geist";
import showcases from "../token-studio/showcases.json";
import { TokenStudio } from "../token-studio/studio";

export const metadata: Metadata = {
  title: "Token studio — bambiui",
  description: "Edit the design tokens of every Base UI component on live examples and export CSS, Tailwind, JSON or W3C design tokens.",
};

export default function StudioPage() {
  return <TokenStudio sources={showcases} fontClassName={geist.variable} />;
}
