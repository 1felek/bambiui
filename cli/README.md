# bambiui

Adds a design made in the bambiui studio to a React project that uses Base UI. It writes plain CSS and, if you want them, React examples you own. There is no runtime package.

```sh
npx bambiui init bui1_…      # the code from "Copy design code" in the studio
npx bambiui add button dialog
npx bambiui update bui1_…    # after changing the design
```

- `init` writes `bambiui.json` and `bambiui.css`, plus a Tailwind v4 theme when the project uses Tailwind 4. It then prints the import and install steps; it does not edit your layout or install packages.
- `add` copies examples to `components/bui/`. They are yours to edit, and are not replaced without `--overwrite`.
- `update` writes the CSS again from a new design, or from your edits to `bambiui.json`.
- `list` shows every component. `--dry-run` shows what would change. `--help` lists the path options, which are kept in `bambiui.json` under `output`.

Generated CSS is replaced on every run, so change the design rather than that file. A file bambiui did not write is never replaced without `--overwrite`, and if one file is refused, none are written.

Everything stays inside the project folder. An output that a symlink or Windows junction leads out of it is refused, also with `--overwrite`; links that stay inside work. In a monorepo, run the CLI in the package that owns the files, or name that package:

```sh
npx bambiui init --cwd packages/ui
```

Two outputs cannot be the same file, and none can be `bambiui.json` or `package.json`. Names that differ only in upper and lower case count as the same on every system.

Each file is replaced whole, so a run that fails leaves it old or new, never cut. If a run stops part way, the message says how to finish it. One run at a time writes to a project: others wait a few seconds for `bambiui.json.lock`. If a killed run left that file behind, the next one says so; delete it when no bambiui is running. Fields you add to `bambiui.json` yourself are kept.

The files `add` copies today are examples: each shows the variants of one component, with sample text. Take the markup you need from them. Components to import and use as they are, such as `<Button variant="soft">`, are planned and are not in this version.

## Your AI agent

`npx bambiui mcp` is a [Model Context Protocol](https://modelcontextprotocol.io) server, so your own agent can create design systems and change any token of any component. In Claude Code:

```sh
claude mcp add bambiui -- npx -y bambiui@latest mcp
```

Other agents take the same command in their MCP settings: `npx` with the arguments `-y`, `bambiui@latest`, `mcp`.

- In the studio: the agent opens [the studio](https://bambiui.com/studio) in your browser and you press Connect. It then works on the design system you have open, and you see and can undo each change. A system it creates stays until you delete it in the studio. If you open another system, the agent has to read that one before it can change it or copy it to the project. The connection is a server on `127.0.0.1` with a key that changes on every start; it answers only the studio.
- In the project: the agent changes `bambiui.json` and writes the CSS again. It can also copy a design from the studio to the project, or back.
- `--cwd <path>` sets the project folder, `--no-open` prints the link instead of opening a browser, and `--studio <url>` connects to another copy of the studio.

Version 0.5.1 changes a design in the studio only when it is the one the agent read. Agents that still run 0.5.0 change whichever is open, so start a new session after updating. If the agent asks you to reload the studio, that tab is from before 0.5.1.

Version 0.5 adds the MCP server. Version 0.4 adds 14 components Base UI does not have, such as card, badge, alert and pagination. It reads projects set up with 0.3; run `npx bambiui@latest add card` to use one there. If 0.3 says "unknown component" about a design from the studio, use `npx bambiui@latest`.

Version 0.3 was a new program. Projects set up with bambiui 0.2 or earlier are not read.

## License

MIT, for the CLI, the CSS it generates and the examples it copies. Your designs are yours.
