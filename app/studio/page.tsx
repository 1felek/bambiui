import type { Metadata } from "next";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { geist } from "../fonts/geist";
import { TokenStudio } from "../token-studio/studio";

export const metadata: Metadata = {
  title: "Token studio — bambiui",
  description: "Edit the design tokens of every Base UI component on live examples and export CSS, Tailwind, JSON or W3C design tokens.",
};

export default async function StudioPage() {
  // The texts that `add` writes, by their path below components/. scripts/build-cli.mjs puts the same into the CLI.
  const folder = join(process.cwd(), "app/token-studio/components");
  const names = (await readdir(folder, { recursive: true })).map(name => name.replaceAll("\\", "/")).filter(name => /\.tsx?$/.test(name)).sort();
  const sources = Object.fromEntries(await Promise.all(names.map(async name => [name, await readFile(join(folder, name), "utf8")])));
  return <TokenStudio sources={sources} fontClassName={geist.variable} />;
}
