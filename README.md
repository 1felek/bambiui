# bambiui

Design systems for Base UI. Pick a starting point, tune it on live examples, and take the CSS and React components to your project.

- [bambiui.com](https://bambiui.com) has the studio. It covers all 37 component families of `@base-ui/react` 1.8 and basics Base UI does not have, such as Card, Badge and Table.
- `npx bambiui init` adds a design to a React project, and `npx bambiui add button` a component that you import and own. See the [CLI](cli/README.md).
- `npx bambiui mcp` lets your own AI agent edit designs, live in the studio or in your project. See [your AI agent](cli/README.md#your-ai-agent).

## Development

Use Node.js 22.18 or later (CI runs 24) and pnpm 10.32.1.

```sh
pnpm install --frozen-lockfile
pnpm dev            # the site
pnpm build          # static export in out/
pnpm build:cli      # the CLI bundle in cli/dist/
pnpm lint
pnpm test           # Node tests
pnpm test:static    # routes and metadata of a build
pnpm test:browser   # the built pages and CLI in Chromium; set CHROME_PATH outside macOS
```

[docs/token-studio.md](docs/token-studio.md) explains the code, the output formats, how to add a component and how to release the CLI.

For project planning, delivery checkpoints and review coordination, see [docs/project-management.md](docs/project-management.md).

## License

The CLI, the CSS, the components and the examples it delivers are MIT. No license is granted to the rest of the repository, except where MIT was granted before. See [licensing](docs/licensing.md) for the exact scope. Your designs are yours.
