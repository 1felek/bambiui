# Component matrix

Status: evidence for the plan the owner approved in principle on 2026-12-26; the reviewer's verdict is recorded in [roadmap.md](roadmap.md).

**Now: 28 PASS, 24 PARTIAL, 0 FAIL**, with the example repairs of S6-01 (#50) on top of main at `e99e747`. PASS means the automated checks found nothing open. It is not visual or screen reader acceptance: those are UNVERIFIED for every row.

- **Audit, at `3706f4a`:** all 52 families, measured in headless Chrome on macOS from CLI output on a page without studio styles, and in the built studio. 22 PASS, 27 PARTIAL, 3 FAIL.
- **Main at `e99e747`:** the audit's `components.mjs` gave the same results in the built studio, so the audit's counts still held.
- **S6-01:** BF-17, BF-18, BF-19, BF-50, BF-51, BF-52 and BF-68 are fixed. Only the rows they touch changed: radio-group, select, combobox, context-menu, toast, tabs, navigation-menu, item, table, badge, alert, breadcrumb, pagination and input-group. For these the names, focus, Tab stops and Breadcrumb contrast were measured again in the built studio with real key events and Chrome's accessibility tree. axe-core and the sweep over the tokens were not run again; every other cell is the audit's.

| Component | Group | Docs link | Composition | Variants | Tokens with effect | State CSS | Light/dark | Portal/scope | Keyboard (stops) | AX | TSX | Standalone | Tests | Overall |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| button | Actions | 200 | PASS | 7 | 22/22 | hafdo | PASS | N/A | PASS (6) | PASS | PASS | PASS | B+edit | PARTIAL BF-54 |
| toggle | Actions | 200 | PASS | 4 | 18/18 | hfdc | PASS | N/A | PASS (2) | PASS | PASS | PASS | B | PARTIAL BF-20 |
| toggle-group | Actions | 200 | PASS | 5 | 17/17 | hfdc | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PARTIAL BF-20 |
| toolbar | Actions | 200 | PASS | 6 | 20/20 | hfdc | PASS | N/A | PASS (6) | PASS | PASS | PASS | B | PARTIAL BF-20 BF-21 |
| input | Forms | 200 | PASS | 8 | 17/17 | fdi | PASS | N/A | PASS (1) | PASS | PASS | PASS | B | PASS |
| field | Forms | 200 | PASS | 5 | 16/16 | – | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PASS |
| fieldset | Forms | 200 | PASS | 2 | 14/14 | – | PASS | N/A | PASS (2) | PASS | PASS | PASS | B | PASS |
| form | Forms | 200 | PASS | 3 | 14/14 | – | PASS | N/A | PASS (5) | PASS | PASS | PASS | B | PASS |
| number-field | Forms | 200 | PASS | 9 | 17/17 | hfdi | PASS | N/A | PASS (8) | PASS | PASS | PASS | B | PASS |
| otp-field | Forms | 200 | PASS | 8 | 17/17 | fdci | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PASS |
| checkbox | Forms | 200 | PASS | 7 | 15/15 | fdci | PASS | N/A | PASS (5) | PASS | PASS | PASS | B | PASS |
| checkbox-group | Forms | 200 | PASS | 3 | 14/14 | – | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PASS |
| radio-group | Forms | 200 | PASS | 7 | 17/17 | fdci | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PARTIAL BF-20 |
| switch | Forms | 200 | PASS | 6 | 17/17 | fdci | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PARTIAL BF-20 |
| slider | Forms | 200 | PASS | 7 | 21/21 | fd | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PARTIAL BF-22 BF-20 |
| select | Pickers and menus | 200 | PASS | 9 | 27/27 | fdoi | PASS | PASS | PASS (8) | PASS | PASS | PASS | B | PARTIAL BF-21 BF-20 |
| combobox | Pickers and menus | 200 | PASS | 7 | 30/30 | fdo | PASS | PASS | PASS (6) | PASS | PASS | PASS | B | PARTIAL BF-22 BF-21 BF-20 |
| autocomplete | Pickers and menus | 200 | PASS | 8 | 27/27 | fdo | PASS | PASS | PASS (7) | PASS | PASS | PASS | B | PARTIAL BF-22 BF-21 BF-20 |
| menu | Pickers and menus | 200 | PASS | 11 | 20/20 | do | PASS | PASS | PASS (10) | PASS | PASS | PASS | B | PARTIAL BF-20 |
| context-menu | Pickers and menus | 200 | PASS | 6 | 15/15 | o | PASS | PASS | PASS (5), by a button | PASS | PASS | PASS | B | PARTIAL BF-20 |
| menubar | Pickers and menus | 200 | PASS | 4 | 17/17 | hfdo | PASS | PASS | PASS (3) | PASS | PASS | PASS | B | PARTIAL BF-20 |
| dialog | Overlays | 200 | PASS | 5 | 18/18 | o | PASS | PASS | PASS (5) | PASS | PASS | PASS | B+popup | PASS |
| alert-dialog | Overlays | 200 | PASS | 2 | 21/21 | ho | PASS | PASS | PASS (2) | PASS | PASS | PASS | B | PARTIAL BF-54 |
| drawer | Overlays | 200 | PASS | 5 | 18/18 | o | PASS | PASS | PASS (5) | PASS | PASS | PASS | B | PASS |
| popover | Overlays | 200 | PASS | 9 | 16/16 | o | PASS | PASS | PASS (9) | PASS | PASS | PASS | B | PASS |
| preview-card | Overlays | 200 | PASS | 4 | 17/17 | fo | PASS | PASS | PASS (4) | PASS | PASS | PASS | B | PASS |
| tooltip | Overlays | 200 | PASS | 7 | 14/14 | o | PASS | PASS | PASS (7) | PASS | PASS | PASS | B | PASS |
| toast | Overlays | 200 | PASS | 6 | 20/20 | hfo | PASS | PASS | PASS (6) | PASS | PASS | PASS | B | PASS |
| tabs | Navigation | 200 | PASS | 4 | 21/21 | hfdc | PASS | N/A | PASS (8) | PASS | PASS | PASS | B | PARTIAL BF-21 BF-20 |
| navigation-menu | Navigation | 200 | PASS | 3 | 24/24 | hfoc | PASS | PASS | PASS (6) | PASS | PASS | PASS | B | PARTIAL BF-21 BF-20 |
| accordion | Navigation | 200 | PASS | 5 | 17/17 | hfdo | PASS | N/A | PASS (10) | PASS | PASS | PASS | B | PASS |
| collapsible | Navigation | 200 | PASS | 3 | 17/17 | hfdo | PASS | N/A | PASS (3) | PASS | PASS | PASS | B | PASS |
| avatar | Display | 200 | PASS | 3 | 12/13 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PARTIAL BF-49 |
| progress | Display | 200 | PASS | 4 | 15/15 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PARTIAL BF-20 |
| meter | Display | 200 | PASS | 3 | 15/15 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PARTIAL BF-20 |
| scroll-area | Display | 200 | PASS | 4 | 17/17 | hf | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PASS |
| separator | Display | 200 | PASS | 2 | 5/5 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PASS |
| card | Beyond | n/a | native+button+field | 10 | 23/23 | hf | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PASS |
| item | Beyond | n/a | native+avatar+button+menu | 12 | 27/27 | hf | PASS | via menu | PASS (4) | PASS | PASS | PASS | B | PASS |
| table | Beyond | 200 | native+checkbox+input+menu+button | 17 | 27/27 | hfoc | PASS | via menu | PASS (67) | PASS | PASS | PASS | B | PARTIAL BF-54 |
| badge | Beyond | n/a | native | 15 | 21/21 | hf | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PASS |
| kbd | Beyond | 200 | native+button+tooltip | 10 | 18/18 | – | PASS | N/A | PASS (3) | PASS | PASS | PASS | B | PASS |
| alert | Beyond | 200 | native | 13 | 18/18 | hf | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PASS |
| empty | Beyond | n/a | native+avatar+button | 6 | 25/25 | – | PASS | N/A | PASS (5) | PASS | PASS | PASS | B | PASS |
| skeleton | Beyond | 200 | native | 8 | 8/8 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PARTIAL BF-23 BF-20 |
| spinner | Beyond | 200 | native+button | 8 | 14/14 | – | PASS | N/A | PASS (2) | PASS | PASS | PASS | B | PARTIAL BF-23 |
| breadcrumb | Beyond | 200 | native+menu | 9 | 14/14 | hfo | PASS | via menu | PASS (19) | PASS | PASS | PASS | B | PASS |
| pagination | Beyond | 200 | native | 11 | 20/20 | hfdc | PASS | N/A | PASS (61) | PASS | PASS | PASS | B | PARTIAL BF-20 |
| button-group | Beyond | 200 | native+button+input+menu | 11 | 17/17 | hfo | PASS | via menu | PASS (26) | PASS | PASS | PASS | B | PASS |
| input-group | Beyond | 200 | native+button+field+input+menu | 14 | 11/11 | fdi | PASS | via menu | PASS (19) | PASS | PASS | PASS | B | PASS |
| textarea | Beyond | 200 | native+field | 9 | 5/5 | d | PASS | N/A | PASS (8) | PASS | PASS | PASS | B | PASS |
| native-select | Beyond | 200 | native+field | 8 | 4/4 | d | PASS | N/A | PARTIAL (7) | PASS | PASS | PASS | B | PARTIAL, native popup unverified |

- **Overall:** FAIL when a shown variant is broken, PARTIAL when a finding or a gap applies. Two kinds of findings are not marked per row: those about the engine, the exports or the tests as a whole (BF-09, BF-16, BF-24, BF-34, BF-53), and the missing read-only styles of BF-54. A menu inside another component (item, table, breadcrumb, button-group, input-group) is judged in the menu row.
- **Docs link:** HTTP status of the studio's link; n/a when there is none by design.
- **Composition:** PASS means the family's own Base UI parts are used without a wrapper; for the basics, the parts used.
- **Tokens with effect:** each token was changed and the computed style compared at rest, hovered, active, focused and open.
- **State CSS:** h hover, a active, f focus, d disabled, o open, c checked or selected, i invalid; a dash means none.
- **Light/dark:** colors change and text contrast passes in Fawn, Moss and Flint.
- **Portal/scope:** the popup takes the mode of `<body>`, as documented.
- **Keyboard:** real key events; the number is Tab stops, all with visible focus.
- **AX:** axe-core 4.14.1 (audit only) and Chrome's accessibility tree. Not a screen reader.
- **TSX:** identical to the example file, typechecks and bundles. **Standalone:** rendered with only `bambiui.css`.
- **Tests:** what CI covers today. B is variables, classes, jsdom render, visible size, typecheck and bundle; since S6-01 also the names, ids and focus of the examples in jsdom. In a browser only Button (edit) and Dialog (popup) have an interaction test (BF-34).
