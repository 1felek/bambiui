# Baseline

Status: evidence for the plan the owner approved in principle on 2026-12-26; the reviewer's verdict is recorded in [roadmap.md](roadmap.md).

| | |
| --- | --- |
| Commit | `3706f4a760642954da105024e7a83513b9852916`, local HEAD and remote `main` |
| Verified | 2026-12-25 21:03 UTC, in a clean clone with no remote |
| Repository | github.com/1felek/bambiui. The local remote uses `z8inn/bambiui`, which redirects to it (same repository id) |
| System | macOS 27.2.1 arm64, Node.js 24.22.3, pnpm 10.32.1, installed Chrome |
| CI for this commit | [run 51846249866](https://github.com/1felek/bambiui/actions/runs/51846249866), success |

| Command | Exit | Result | Seconds |
| --- | --- | --- | --- |
| `pnpm install --frozen-lockfile` | 0 | | 3 |
| `pnpm build` | 0 | 15 static pages | 10 |
| `pnpm build:cli` | 0 | | 1 |
| `pnpm lint` | 0 | | 5 |
| `pnpm exec tsc --noEmit --incremental false` | 0 | | 3 |
| `pnpm test` | 0 | 86 of 86 | 25 |
| `pnpm test:static` | 0 | 4 kept routes, 15 retired or unknown routes, 10 retired distribution paths | <1 |
| `pnpm test:browser --screenshots` | 0 | 12 of 12 | 13 |

Independent checks ran in parallel; the browser check ran alone. No check failed or was skipped.

## New evidence from this audit

One-time checks, not part of CI. "Script" names the file in [evidence/](evidence/README.md) that repeats the check, where there is one. The same folder reproduces the P1 findings and most P2 findings.

| Area | Result | Script |
| --- | --- | --- |
| Published CLI | 0.3.0, 0.4.0 and 0.5.0 rebuild byte for byte from commits. A build from the repository root differs only in path comments | `releases.mjs` |
| Old designs | Codes and files from 0.3.0, 0.4.0 and 0.5.0 load with every value equal | `engine.mjs` |
| Design input | About 383,000 generated inputs; one fault (BF-37) | `engine.mjs`, a smaller run |
| Tokens | 911 of 912 visibly change something (BF-49) | `components.mjs`, BF-49 only |
| Studio engine, CLI and MCP output | 90 of 90 comparisons equal, apart from the intended header line and `output` field | `engine.mjs` |
| Consumers, all 52 components | Vite and Next.js, each with plain CSS and Tailwind v4: strict typecheck, build and Chrome pass. React 18 and Base UI 1.8.0 pass on Vite | – |
| Node.js for the CLI | 20.0.0, 20.20.2, 22.24.0, 24.24.0 pass on macOS | – |
| MCP | SDK clients 1.32.3 and 2.6.0 connect, list, call and close; the second negotiates 2026-07-28 in its auto and pinned modes, not by default | `sdk.mjs` |
| Bridge | Foreign, missing and `null` origins, wrong keys and other network addresses are refused | `mcp.mjs`, without the network addresses |
| Licensing | The CLI bundle holds exactly the files licensed as MIT; historical grants are unchanged | `releases.mjs`, the bundle only |
| Live site | All 15 studio chunks and fonts equal this build; retired registry files are 404 | – |

## Not verified

- Real agents: Claude Code, Codex, Cursor, VS Code.
- Screen readers, real Windows High Contrast, Safari, Firefox, touch devices, real browser zoom, visual quality.
- Windows anywhere; Linux beyond what CI covers.
- Behavior of popups other than Dialog in consumer projects.
- Hosting, npm account and private repository settings.
