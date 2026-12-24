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

Version 0.4 adds 14 components Base UI does not have, such as card, badge, alert and pagination. It reads projects set up with 0.3; run `npx bambiui@latest add card` to use one there. If 0.3 says "unknown component" about a design from the studio, use `npx bambiui@latest`.

Version 0.3 was a new program. Projects set up with bambiui 0.2 or earlier are not read.

## License

MIT, for the CLI, the CSS it generates and the examples it copies. Your designs are yours.
