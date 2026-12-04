# bambiui

A visual styling studio for headless React UI libraries.

**Product migration in progress.** This repository is transitioning from an owned component library with CLI/registry distribution to a styling studio for **Base UI and Radix Primitives**. The existing application at the migration baseline still contains legacy implementation; the new features below are targets, not shipped claims.

## Target workflow

1. Select Base UI or Radix Primitives.
2. Create Color, Spacing, Shape and Typography foundations.
3. Customize supported native component parts and states using real previews.
4. Copy or download design tokens, component CSS and native usage examples.
5. Use the selected library directly in your React application.

No bambiui public component API, runtime package, CLI or active component registry in the target architecture. Page building, Figma integration and cloud collaboration are outside the initial scope.

## Project planning

- [Product contract](docs/product-contract.md)
- [Four-sprint roadmap](docs/roadmap.md)
- [Issue backlog](https://github.com/1felek/bambiui/issues)
- [Agent instructions](AGENTS.md)

The [legacy README and implementation baseline](https://github.com/1felek/bambiui/blob/5a1c45fbc1a85262f199000e6485c27bd553e281/README.md) describe the existing System-first application and historical acceptance results. Those results do not certify the new architecture. The retirement inventory (#2) governs data/release compatibility and removal order.

## Development during transition

Node.js 22.15+ and the repository's declared pnpm version. Install dependencies with the lockfile, then run:

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm lint
```

The current Next.js production build uses static export (`out/`). Until #3 lands, dev/build still invokes legacy source/registry generation; this is transitional, not a new-product requirement. Follow issue acceptance criteria and the exact current package scripts. Do not publish or deploy automatically.

## License and data

Previously distributed CLI and shared-source MIT grants remain valid. See [LICENSE](LICENSE) and [licensing scope](docs/licensing.md); public repository visibility is not a blanket MIT grant. Preserve user-created data and recovery during the migration. No automatic clearing of browser storage.
