import type { Metadata } from "next";
import { Landing } from "../token-studio/landing";
import { landingFont } from "./_landing/fonts";

export const metadata: Metadata = {
  title: "bambiui — design tokens for Base UI",
  description: "Pick a brand color, tune every Base UI component and take the tokens and styles to your project.",
};

export default function LandingPage() {
  return <Landing fontClassName={landingFont.variable} />;
}
