"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { encode, resolve } from "./core.ts";
import { SiteFooter, SiteHeader } from "./site-nav";
import { useStudio } from "./store";
import page from "./studio.module.css";
import styles from "./docs.module.css";

const component = `import { Button } from "@base-ui/react/button";

export default function Page() {
  return <Button className="bui-button">Save changes</Button>;
}`;
const theme = `@import "tailwindcss";
@import "./bambiui.tailwind.css";`;
const themed = `<div className="rounded-md bg-primary p-bui-md text-on-primary">Hello</div>`;

function Code({ label, children }: { label: string; children: string }) {
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), 1800);
    return () => clearTimeout(timer);
  }, [note]);
  return <div className={styles.code}>
    <pre tabIndex={0} aria-label={label}>{children}</pre>
    <button type="button" aria-label={`Copy ${label}`} onClick={() => navigator.clipboard.writeText(children).then(() => setNote("Copied"), () => setNote("Copy failed"))}>{note || "Copy"}</button>
    <span className={page.hidden} role="status">{note}</span>
  </div>;
}

export function Docs({ fontClassName }: { fontClassName: string }) {
  const { design } = useStudio();
  const colors = useMemo(() => resolve(design).light, [design]), code = useMemo(() => encode(design), [design]);
  return <div className={`${page.page} ${fontClassName}`} style={{ "--p": colors["color.primary"], "--on": colors["color.onPrimary"] } as React.CSSProperties}>
    <SiteHeader />
    <main className={styles.docs}>
      <h1>Get started</h1>
      <p>bambiui styles <a href="https://base-ui.com">Base UI</a> components with plain CSS. The CLI puts your design in a React project, and there is no bambiui package to import. The CLI needs Node 20 or later.</p>

      <h2 id="install">1. Install Base UI</h2>
      <Code label="install command">npm install @base-ui/react</Code>

      <h2 id="init">2. Add your design</h2>
      <p>In the <Link href="/studio">studio</Link>, open Export and choose Copy design code. Then run this in your project folder. The code below is the design saved in this browser.</p>
      <Code label="init command">{`npx bambiui init ${code}`}</Code>
      <p>This writes <code>bambiui.json</code>, your design, and <code>bambiui.css</code>, its tokens and styles. The CLI prints where they are. Without a code, you get the default design.</p>

      <h2 id="css">3. Import the CSS</h2>
      <p>Import it once, in your root layout or entry file. In a Next.js project that is <code>app/layout.tsx</code>:</p>
      <Code label="CSS import">{`import "./bambiui.css";`}</Code>

      <h2 id="component">4. Use a component</h2>
      <p>Put the <code>bui-*</code> classes on Base UI parts:</p>
      <Code label="component example">{component}</Code>
      <p>Or copy ready-made examples to <code>components/bui/</code>, or <code>src/components/bui/</code> if your project has a <code>src</code> folder. Each file has every variant of one component. The files are yours to edit.</p>
      <Code label="add command">npx bambiui add button dialog</Code>
      <p>If a component needs another package, the CLI prints the command to install it. To see every component:</p>
      <Code label="list command">npx bambiui list</Code>

      <h2 id="update">Change the design</h2>
      <p>Copy the new code from the studio and run:</p>
      <Code label="update command">{`npx bambiui update ${code}`}</Code>
      <p>You can also edit <code>bambiui.json</code> and run <code>npx bambiui update</code>. Don&apos;t edit <code>bambiui.css</code>: every run writes it again. Your copied examples stay as they are.</p>

      <h2 id="dark">Dark mode</h2>
      <p>Set <code>data-bui-mode</code> on <code>&lt;html&gt;</code>. Without it, the page is light; it does not follow the system setting by itself.</p>
      <Code label="dark mode example">{`<html lang="en" data-bui-mode="dark">`}</Code>
      <p>It also works on one part of the page. Popups render at the end of <code>&lt;body&gt;</code>, so give their <code>Portal</code> a <code>container</code> inside that part.</p>

      <h2 id="tailwind">Tailwind v4</h2>
      <p>Tailwind is optional. If your project has v4, <code>init</code> also writes <code>bambiui.tailwind.css</code>. Import it in your main CSS file, after Tailwind, and keep the <code>bambiui.css</code> import from step 3.</p>
      <Code label="Tailwind import">{theme}</Code>
      <p>Utilities then use your tokens, and <code>dark:</code> follows <code>data-bui-mode</code>.</p>
      <Code label="Tailwind example">{themed}</Code>

      <h2 id="manual">Without the CLI</h2>
      <ol>
        <li>Install Base UI, as in step 1.</li>
        <li>In the <Link href="/studio">studio</Link>, open Export and download <code>bambiui.css</code>. For Tailwind v4, download <code>tailwind.css</code> too.</li>
        <li>Import the files as above, with the names you saved them under.</li>
        <li>Copy the components you need from the TSX tab. The interactive Table also needs <code>@tanstack/react-table</code>.</li>
      </ol>
      <p>For every option, run <code>npx bambiui --help</code>.</p>
    </main>
    <SiteFooter />
  </div>;
}
