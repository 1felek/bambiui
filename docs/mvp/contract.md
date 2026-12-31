# MVP contract

Status: **approved by the owner on 2026-12-26** as the MVP product contract. **Amended for #110, approved by the owner on 2026-12-27:** the first row of the table and commitment 8. That approves the product decision; the source of all 52 families is built; published 0.6.0 installs it, and production acceptance at `d6ef26d` verified its equality with the Studio. It replaces the one that PR #42 removed. "Holds" was checked at `3706f4a`; IDs are in [findings.md](findings.md), and the work that closes the gaps is in [roadmap.md](roadmap.md). The table keeps the baseline; the notes name what Sprints 5 to 7 changed since.

**An agent-native design system studio for Base UI.**

| Term | At the baseline | Note |
| --- | --- | --- |
| React first; native Base UI composition. Reusable components are a thin source layer that the user owns, without a runtime package | Amended for #110, not met | Until 2026-12-27 the row said "React first; native Base UI composition, no wrapper API". `add` on main installs the layer, which has all 52 families, and published 0.5.1 copies showcases: [component-api.md](component-api.md) |
| Base UI is the primary foundation | Holds, version unstated | Say "Base UI 1.8" wherever coverage is claimed (BF-09) |
| 52 families: all 37 of Base UI 1.8, plus 15 basics | Registered; not all accepted | At the baseline 22 pass, 27 partial, 3 fail. After Sprint 7: 41 pass, 11 partial, 0 fail in the automated checks: [component-matrix.md](component-matrix.md) |
| Studio first, local first | Holds | Say on the site that designs live only in this browser (BF-63) |
| One engine for Studio, CLI and MCP | Holds, except contrast pairs | BF-16, fixed in S6-04: the studio and the agent use the pairs in the catalog |
| CSS variables and plain CSS | Holds | |
| Tailwind v4 theme | Works; utilities do not reach components | BF-24 |
| JSON, design tokens and TSX exports | Holds, except durations | BF-23, fixed in S6-03. The token format is a Community Group report; avoid calling it a W3C standard |
| Files belong to the user | Partly | `update` deleted fields it does not know (BF-08), fixed in S5-02 and S5-04 |
| The user's own agent, over MCP | Holds with SDK clients; real agents unverified | BF-02, BF-03, BF-10 and BF-11 are fixed in S5-04 and S5-05. BF-12 and BF-13 are open |
| Static deployment | Holds | Hosting settings are left to Sprint 10 (BF-33) |
| No required bambiui runtime dependency | Holds | Exception to state: the Table example needs `@tanstack/react-table`, plain variants included |

## Commitments

These bind every change from now on. Where the baseline does not meet one yet, the finding is named.

1. **Project boundary.** The CLI and the MCP server write only inside the project: the folder they run in, or the one given with `--cwd`. A path that leaves it is refused with nothing written, also through a symbolic link or a Windows junction, and `--overwrite` does not change that. Links that stay inside keep working, and so does a project folder that is itself reached through a link. In a monorepo, run the command for the package that should own the files, for example `npx bambiui update --cwd packages/ui`. Not met at the baseline (BF-04); met since S5-03, with tests on Linux and Windows.
2. **Format stability.** `bui1_` codes and `bambiui.json` files from every published CLI since 0.3.0 keep loading with the same values. Within design format version 1, token defaults and compatibility are preserved.
   - A compatibility change that cannot be avoided, a changed default included, needs an explicit migration strategy and the owner's approval, case by case. Neither is enough alone, and none is approved so far.
   - CSS corrections that change no token default are allowed and listed in the release notes. The approved outline on the active list option (BF-21) is one.
   - Not guarded by tests at the baseline (BF-14, BF-15). Since S5-02 one test loads the output of 0.3.0, 0.4.0 and 0.5.0, since package g of #110 of 0.5.1 too, and another pins all defaults.
3. **Version skew.** A published CLI keeps working with the deployed studio. For changes to the agent connection, the studio is deployed before a CLI that needs them. For new components or tokens, the CLI is published before the studio offers them.
4. **Supported environments.** Base UI 1.8.0 or later 1.x, React 18 and 19, Node.js 20 or later, Tailwind v4. A system or browser is listed only once it was tested.
5. **Limits stated to users.** One writer at a time per design system and per project; storage in one browser only.
6. **Dependencies.** The published CLI has no runtime dependencies. The official MCP SDK may be added for tests only, once its compatibility and license are verified, and never reaches the published CLI. Any other new package needs the owner's permission first.
7. **Development gates.** `main` takes changes through a pull request with successful CI. GitHub requires no approval count, because there is one maintainer. Independent review is still a gate: someone who did not write the change reviews the exact commit, and the result is recorded in the pull request before it is merged. Not met at the baseline (BF-32); met since S5-01, with a ruleset on `main` that nobody can bypass.

8. **Reusable components** (added for #110, approved on 2026-12-27; not met until its work packages are accepted). `add` installs components that an app imports and gives its own children, values and handlers, not showcases.
   - They pass Base UI's props, refs, events and `render` through, and add only variants the CSS has.
   - The studio renders the files the CLI installs. There is one implementation.
   - The files belong to the user. `update` never changes them. `add` replaces a file only when it is named together with `--overwrite`, and an old showcase only in the same way.
   - A class or attribute that an installed component uses is not renamed within design format version 1.
   - Under rule 3, the site shows components only after the CLI that installs them is published and independently verified. Until then its TSX tab and docs stay with the showcases: [component-api.md](component-api.md#work-packages).

## Out of scope for the MVP

Hosted AI, accounts, databases, cloud sync, other UI frameworks, Radix, page builders, new component families.

## Unchanged from before

User data in browsers is never cleared, and `/examples/page-editor` stays. Historical MIT grants stay as in [licensing](../licensing.md). Old npm packages stay published. Only the owner publishes.
