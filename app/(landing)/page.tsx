import type { Metadata } from "next";
import { productDescription, productTitle } from "../product-copy";
import { Landing } from "../token-studio/landing";
import { landingFont } from "./_landing/fonts";

export const metadata: Metadata = {
  title: `bambiui — ${productTitle}`,
  description: productDescription,
};

export default function LandingPage() {
  return <Landing fontClassName={landingFont.variable} />;
}
