import type { Metadata } from "next";
import { Docs } from "../../token-studio/docs";
import { landingFont } from "../_landing/fonts";

export const metadata: Metadata = {
  title: "Get started — bambiui",
  description: "Install Base UI, add your design with the bambiui CLI and use your first component.",
};

export default function DocsPage() {
  return <Docs fontClassName={landingFont.variable} />;
}
