"use client";
import Link from "next/link";
import { useMemo } from "react";
import { agentCommand, agentConfig, codexCommand, Code } from "./code";
import { encode, resolve } from "./core.ts";
import { SiteFooter, SiteHeader } from "./site-nav";
import { useStudio } from "./store";
import page from "./studio.module.css";
import styles from "./docs.module.css";

const component = `"use client";
import { Button } from "@/components/bui/button";

export default function Page() {
  return <Button variant="soft" onClick={() => alert("Saved")}>Save changes</Button>;
}`;
const byHand = `import { Button } from "@base-ui/react/button";

<Button className="bui-button">Save changes</Button>`;
const theme = `@import "tailwindcss";
@import "./bambiui.tailwind.css";
@import "./bambiui.css" layer(components);`;
const themed = `<div className="rounded-md bg-primary p-bui-md text-on-primary">Hello</div>`;

export function Docs({ fontClassName }: { fontClassName: string }) {
  const { design } = useStudio();
  const colors = useMemo(() => resolve(design).light, [design]), code = useMemo(() => encode(design), [design]);
  return <div className={`${page.page} ${fontClassName}`} style={{ "--p": colors["color.primary"], "--on": colors["color.onPrimary"] } as React.CSSProperties}>
    <SiteHeader />
    <main className={styles.docs}>
      <h1>Get started</h1>
      <p>bambiui styles <a href="https://base-ui.com">Base UI</a> components with plain CSS. The CLI puts your design in a React project, with components that are yours to edit. There is no bambiui package to import. The CLI needs Node 20 or later.</p>

      <h2 id="install">1. Install Base UI</h2>
      <Code label="install command">npm install @base-ui/react</Code>
      <p>bambiui is made for Base UI 1.8 and works with later 1.x versions, on React 18 or 19. If your project has an older Base UI, the CLI says so and prints the command that updates it. It installs no packages itself.</p>

      <h2 id="init">2. Add your design</h2>
      <p>In the <Link href="/studio">studio</Link>, open Export and choose Copy design code. Then run this in your project folder. The code below is the design saved in this browser.</p>
      <Code label="init command">{`npx bambiui init ${code}`}</Code>
      <p>This writes <code>bambiui.json</code>, your design, and <code>bambiui.css</code>, its tokens and styles. The CLI prints where they are. Without a code, you get the default design.</p>

      <h2 id="css">3. Import the CSS</h2>
      <p>Import it once, in your root layout or entry file. In a Next.js project that is <code>app/layout.tsx</code>. With Tailwind v4, skip this step and follow <a href="#tailwind">Tailwind v4</a> instead.</p>
      <Code label="CSS import">{`import "./bambiui.css";`}</Code>

      <h2 id="component">4. Add a component</h2>
      <Code label="add command">npx bambiui add button</Code>
      <p>This writes <code>button.tsx</code> and the helper it imports, <code>cx.ts</code>, to <code>components/bui/</code>, or <code>src/components/bui/</code> if your project has a <code>src</code> folder. Import it and give it your own content:</p>
      <Code label="component example">{component}</Code>
      <p><code>@/</code> stands for the alias of your source folder; a relative path works as well. <code>&quot;use client&quot;</code> is for Next.js, in a file with handlers or state.</p>
      <p>A component is a thin layer over Base UI, with Base UI&apos;s own props and parts. The files are yours to edit, and <code>add</code> does not replace one that differs unless you name it with <code>--overwrite</code>. To see how one is used, add its example to the folder <code>examples</code>:</p>
      <Code label="examples command">npx bambiui add dialog --examples</Code>
      <p>The example of Table also needs <code>@tanstack/react-table</code>, and the CLI prints the command to install it. To see every component:</p>
      <Code label="list command">npx bambiui list</Code>
      <p>You can also put the <code>bui-*</code> classes on Base UI parts yourself:</p>
      <Code label="class example">{byHand}</Code>

      <h2 id="update">Change the design</h2>
      <p>Copy the new code from the studio and run:</p>
      <Code label="update command">{`npx bambiui update ${code}`}</Code>
      <p>You can also edit <code>bambiui.json</code> and run <code>npx bambiui update</code>. Don&apos;t edit <code>bambiui.css</code>: every run writes it again. <code>update</code> never touches your components.</p>
      <p>A newer version of a component comes with <code>add</code>. Look at what it would change first, since your edits to that file are lost:</p>
      <Code label="newer component command">npx bambiui@latest add button --overwrite --dry-run</Code>
      <p>Then run it without <code>--dry-run</code>.</p>
      <p>One run at a time writes to a project. If a stopped run left <code>bambiui.json.lock</code> behind, the next one says so. Delete that file when no bambiui is running.</p>

      <h2 id="upgrade">From 0.5 or earlier</h2>
      <p>There, <code>add</code> copied examples with sample text to the same file names. They keep working, and are not replaced unless you name them with <code>--overwrite</code>.</p>
      <ul>
        <li>Run <code>npx bambiui@latest</code>, so that an older version does not write examples again.</li>
        <li>To replace one, first see what your app imports from it: <code>npx bambiui@latest add button --overwrite --dry-run</code> lists the names that go away. Then run <code>npx bambiui@latest add button --examples --overwrite</code> and import those names from <code>@/components/bui/examples/button</code>.</li>
        <li>To keep both, install beside the old files with <code>--components</code> and another folder.</li>
        <li>With Tailwind v4, remove an import of <code>bambiui.css</code> that has no layer, and import it as in <a href="#tailwind">Tailwind v4</a>. Otherwise utilities do nothing on components.</li>
      </ul>

      <h2 id="monorepo">Monorepos</h2>
      <p>Run the CLI in the package that owns the files, or name that package with <code>--cwd</code>:</p>
      <Code label="monorepo command">npx bambiui init --cwd packages/ui</Code>
      <p>The CLI writes only inside that folder. If a symlink or Windows junction leads a file out of it, the CLI stops, writes nothing and shows where the link goes.</p>

      <h2 id="agent">Use your AI agent</h2>
      <p>Tell your own agent what you want, and it creates design systems and changes the tokens of any component. It does that through the bambiui MCP server, which runs on your computer and is part of the CLI. It needs Node 20 or later.</p>

      <h3 id="agent-add">Add the server</h3>
      <p>In Claude Code, run this in your project folder:</p>
      <Code label="Claude Code command">{agentCommand}</Code>
      <p>In Codex:</p>
      <Code label="Codex command">{codexCommand}</Code>
      <p>For Cursor, save this as <code>.cursor/mcp.json</code> in your project. For VS Code, save it as <code>.mcp.json</code>. Many other agents take the same text in their MCP settings.</p>
      <Code label="MCP configuration">{agentConfig}</Code>
      <p>Start a new session with your agent afterwards, so it finds the server.</p>

      <h3 id="agent-studio">Work in the studio</h3>
      <ol>
        <li>Ask for a change and mention the studio, for example: “Open the bambiui studio and make my buttons fully round and 44 pixels high.”</li>
        <li>The studio opens in your browser. Choose Connect at the bottom of the page. If the browser asks to allow access to this device, allow it.</li>
        <li>Each change shows on the live examples right away. Undo takes it back. A system the agent created stays until you delete it in the menu. To end the connection, choose Agent connected at the top of the page, then Disconnect.</li>
      </ol>
      <p>The agent works on the design system you have open. The starters stay as they are: the first change to one makes a copy.</p>

      <h3 id="agent-project">Work in your project</h3>
      <p>Without the studio, the agent changes <code>bambiui.json</code> in your project and writes the CSS again. It can also copy a design between the studio and your project, read what a component exports with its source, and add components and their examples.</p>

      <h3 id="agent-ask">What you can ask for</h3>
      <ul>
        <li>“Create a calm, dense design system around #0f8a6d and show it in the studio.”</li>
        <li>“Make the corners smaller everywhere, but keep the badges round.”</li>
        <li>“Which tokens does the dialog have? Give it more padding and a softer shadow.”</li>
        <li>“Is any text hard to read in dark mode? Fix it.”</li>
        <li>“Copy the studio&apos;s design to this project and add button and dialog.”</li>
      </ul>
      <p>The agent has the same tokens and limits as the studio. A value outside them is refused, and then nothing changes.</p>

      <h3 id="agent-help">If it doesn&apos;t work</h3>
      <ul>
        <li>The agent doesn&apos;t find bambiui: start a new session. In Claude Code, <code>claude mcp list</code> shows if the server runs.</li>
        <li>The studio can&apos;t connect: use Chrome, Edge or Firefox, since Safari can block it. If you refused access before, allow it in the browser&apos;s settings for this site. The studio and the agent have to be on the same computer.</li>
        <li>The studio tab was closed: ask the agent to connect to the studio again.</li>
        <li>You stopped the agent during a change: it may have reached the studio already. Undo takes back a changed value. A new design system stays until you delete it.</li>
        <li>The agent finds no project: add <code>&quot;--cwd&quot;</code> and the path of your project folder after <code>&quot;mcp&quot;</code>.</li>
      </ul>

      <h2 id="dark">Dark mode</h2>
      <p>Set <code>data-bui-mode</code> on <code>&lt;html&gt;</code>. Without it, the page is light; it does not follow the system setting by itself. If the rest of your page turns dark with the system, as a new Next.js project does, light components end up on a dark page: set the attribute, or keep the page light.</p>
      <Code label="dark mode example">{`<html lang="en" data-bui-mode="dark">`}</Code>
      <p>It also works on one part of the page. Popups render at the end of <code>&lt;body&gt;</code>, so give them a container inside that part, as in <code>{"<DialogPopup portal={{ container }}>"}</code>.</p>

      <h2 id="tailwind">Tailwind v4</h2>
      <p>Tailwind is optional. If your project has v4, <code>init</code> also writes <code>bambiui.tailwind.css</code> and prints these lines with the paths of your project. Import both files in your main CSS file, after Tailwind, in place of the import from step 3. The paths are for a file in the same folder.</p>
      <Code label="Tailwind import">{theme}</Code>
      <p>The layer lets utilities change a component, as in <code>className=&quot;bui-button px-10&quot;</code>. If <code>bambiui.css</code> is also imported without it, they do nothing there. Rules of your own outside a layer, such as an <code>{"h2 { … }"}</code> of a project template, win over the components too, so put them in <code>@layer base</code>. Utilities also know your tokens, and <code>dark:</code> follows <code>data-bui-mode</code>.</p>
      <Code label="Tailwind example">{themed}</Code>

      <h2 id="manual">Without the CLI</h2>
      <ol>
        <li>Install Base UI, as in step 1.</li>
        <li>In the <Link href="/studio">studio</Link>, open Export and download <code>bambiui.css</code>. For Tailwind v4, download <code>tailwind.css</code> too.</li>
        <li>Import the files as above, with the names you saved them under.</li>
        <li>In the TSX tab of Export, copy each component you need, and keep its name. Put it, with every file listed under it, in one folder, such as <code>components/bui</code>. For an example, under Usage, make a folder <code>examples</code> in it. The example goes there under its family&apos;s name: save <code>button.example.tsx</code> as <code>examples/button.tsx</code>. The files listed under the example go beside the components, not into <code>examples</code>. The example of Table also needs <code>@tanstack/react-table</code>.</li>
      </ol>
      <p>For every option, run <code>npx bambiui --help</code>.</p>

      <h2 id="limits">Coverage and limits</h2>
      <ul>
        <li>bambiui covers all 37 families of Base UI 1.8, and 15 basics Base UI doesn&apos;t have, such as Card, Badge and Table. It does not cover families that Base UI added after 1.8.</li>
        <li>It is for React. Tailwind is optional, and only version 4 is supported.</li>
        <li>Your design systems are saved in this browser only. There is no account and no sync, and clearing the browser&apos;s data for this site deletes them. To keep or move one, open Export and copy its design code.</li>
        <li>Two limits of forms are open with Base UI 1.8: a reset does not bring every control back, and <code>{"<NativeSelect multiple>"}</code> in a <code>Field</code> gives only its first choice. The <a href="https://github.com/1felek/bambiui/blob/main/cli/README.md#forms-reset-and-multiple-native-selects">README</a> says what an app does.</li>
        <li>Work on a design system in one tab at a time. If two tabs change it at the same moment, the last change stays.</li>
        <li>When the browser&apos;s storage is full or blocked, the studio says which design systems are not saved. Export them before you close the tab. If there is room again by then, the studio keeps that work and shows it the next time, until you save it. A browser that crashes loses it.</li>
      </ul>

      <h2 id="license">License</h2>
      <p>The CLI, the CSS, the components and the examples are under the <a href="https://github.com/1felek/bambiui/blob/main/cli/LICENSE">MIT license</a>. The studio is not open source. Your designs are yours. The <a href="https://github.com/1felek/bambiui/blob/main/docs/licensing.md">licensing page</a> has the exact scope.</p>

      <h2 id="help">Report a problem</h2>
      <p>Open an <a href="https://github.com/1felek/bambiui/issues">issue on GitHub</a>. Add your design code and the versions of bambiui and Base UI. Issues are public, and there is no private way to report a security problem yet: open an issue that only asks for a contact, without the details.</p>
    </main>
    <SiteFooter />
  </div>;
}
