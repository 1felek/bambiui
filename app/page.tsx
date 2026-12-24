import type { Metadata } from "next";
import { productDescription } from "./product-copy";
import { Landing } from "./token-studio/landing";
import { geist } from "./fonts/geist";

export const metadata: Metadata = {
  title: "bambiui — design tokens for Base UI",
  description: productDescription,
};

export default function LandingPage() {
  return <Landing fontClassName={geist.variable} />;
}
