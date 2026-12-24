import type { Metadata } from "next";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { landingFont } from "../../(landing)/_landing/fonts";
import { TokenStudio } from "../../token-studio/studio";

export const metadata: Metadata = {
  title: "Token studio — bambiui",
  description: "Edit the design tokens of every Base UI component on live examples and export CSS, Tailwind, JSON or W3C design tokens.",
};

export default async function StudioPage() {
  const folder = join(process.cwd(), "app/token-studio/examples");
  const names = (await readdir(folder)).filter(name => name.endsWith(".tsx")).sort();
  const sources = Object.fromEntries(await Promise.all(names.map(async name => [name.slice(0, -4), await readFile(join(folder, name), "utf8")])));
  return <TokenStudio sources={sources} fontClassName={landingFont.variable} />;
}
