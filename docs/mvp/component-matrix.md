# Component matrix

Status: evidence for the plan the owner approved in principle on 2026-12-26; the reviewer's verdict is recorded in [roadmap.md](roadmap.md).

**Now: 41 PASS, 11 PARTIAL, 0 FAIL**, after Sprint 7. The eleven are toggle, toggle-group, toolbar, tabs, pagination, navigation-menu, breadcrumb, preview-card, table, avatar and native-select. After Sprint 6 it was 40 and 12: Sprint 7 fixed #81, #91, #92 and #94, and wrote down #105 and #106, which main had before. PASS means the automated checks found nothing open. It is not visual or screen reader acceptance: those are UNVERIFIED for every row, and so are Windows High Contrast, Safari, Firefox and real devices: forced colors were only emulated in Chrome.

- **Audit, at `3706f4a`:** all 52 families, measured in headless Chrome on macOS from CLI output on a page without studio styles, and in the built studio. 22 PASS, 27 PARTIAL, 3 FAIL.
- **Main at `e99e747`:** the audit's `components.mjs` gave the same results in the built studio, so the audit's counts still held.
- **S6-01:** BF-17, BF-18, BF-19, BF-50, BF-51, BF-52 and BF-68 are fixed. Only the rows they touch changed: radio-group, select, combobox, context-menu, toast, tabs, navigation-menu, item, table, badge, alert, breadcrumb, pagination and input-group. For these the names, focus, Tab stops and Breadcrumb contrast were measured again in the built studio with real key events and Chrome's accessibility tree. axe-core and the sweep over the tokens were not run again; every other cell is the audit's.
- **S6-02:** BF-20, BF-21 and BF-22 are fixed, and of BF-54 the reduced motion and most read-only styles. Changed rows: toggle, toggle-group, toolbar, radio-group, switch, slider, select, combobox, autocomplete, menu, context-menu, menubar, tabs, navigation-menu, progress, meter, skeleton and pagination. Measured in the built studio, with forced colors and reduced motion emulated in Chrome, not on Windows. The indeterminate Progress bar was found on the way; it was already so at the audit.
- **S6-03:** BF-23 is fixed, which changes the rows skeleton and spinner; the test of the four durations is the evidence.
- **State gaps after S6-02:** the indeterminate Progress bar has a height and rests in the middle, a read-only Input, Textarea or Input group has a dashed edge, and in forced colors every invalid control has a double edge, since #82 except while one with a pressed style is held down. The row progress changed, and input-group has one more example. The Tab stops of input and input-group were counted again with real keys: input has 10, 4 of them in the date field, where the audit had 1. Measured in the built studio, with forced colors and reduced motion emulated in Chrome, not on Windows.
- **S6-04:** the contrast pairs moved into the catalog, where a test compares them with the CSS (BF-16). No row changed by it.
- **Pressed styles (#82):** the pressed half of BF-54 is fixed, so button and alert-dialog are PASS, and table has only #81 left. Slider has an example of an invalid field, and the solid Alert one with an action, so each has one more Tab stop. The owner accepted the inset ring on the filled Button. Every row with an `a` under State CSS was pressed with the mouse in the built studio, in Fawn light; text contrast was calculated in all six modes. Forced colors were emulated in Fawn; there an invalid Checkbox, Radio, Switch, Select or Slider, and a Combobox with its search in the popup, loses its mark while it is held down (#94).
- **Sprint 7:** #81 (icons in forced colors), #91 (the options of a Checkbox group are 24px apart), #92 (read-only Toolbar input) and #94 (the invalid mark while a control is held down) are fixed, each with a check in the browser smoke. Toolbar has one more example. The limits of the pressed styles in forced colors (#105) and disabled parts that look enabled (#106) are now counted in the rows they touch. Every other cell is as before.

| Component | Group | Docs link | Composition | Variants | Tokens with effect | State CSS | Light/dark | Portal/scope | Keyboard (stops) | AX | TSX | Standalone | Tests | Overall |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| button | Actions | 200 | PASS | 7 | 22/22 | hafdo | PASS | N/A | PASS (6) | PASS | PASS | PASS | B+edit | PASS |
| toggle | Actions | 200 | PASS | 4 | 18/18 | hafdc | PASS | N/A | PASS (2) | PASS | PASS | PASS | B | PARTIAL #105 |
| toggle-group | Actions | 200 | PASS | 5 | 17/17 | hafdc | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PARTIAL #105 |
| toolbar | Actions | 200 | PASS | 7 | 20/20 | hafdc | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PARTIAL #105, #106 |
| input | Forms | 200 | PASS | 8 | 17/17 | fdi | PASS | N/A | PASS (10) | PASS | PASS | PASS | B | PASS |
| field | Forms | 200 | PASS | 5 | 16/16 | – | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PASS |
| fieldset | Forms | 200 | PASS | 2 | 14/14 | – | PASS | N/A | PASS (2) | PASS | PASS | PASS | B | PASS |
| form | Forms | 200 | PASS | 3 | 14/14 | – | PASS | N/A | PASS (5) | PASS | PASS | PASS | B | PASS |
| number-field | Forms | 200 | PASS | 9 | 17/17 | hafdi | PASS | N/A | PASS (8) | PASS | PASS | PASS | B | PASS |
| otp-field | Forms | 200 | PASS | 8 | 17/17 | fdi | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PASS |
| checkbox | Forms | 200 | PASS | 7 | 15/15 | afdci | PASS | N/A | PASS (5) | PASS | PASS | PASS | B | PASS |
| checkbox-group | Forms | 200 | PASS | 3 | 14/14 | – | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PASS |
| radio-group | Forms | 200 | PASS | 7 | 17/17 | afdci | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PASS |
| switch | Forms | 200 | PASS | 6 | 17/17 | afdci | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PASS |
| slider | Forms | 200 | PASS | 8 | 21/21 | afdi | PASS | N/A | PASS (8) | PASS | PASS | PASS | B | PASS |
| select | Pickers and menus | 200 | PASS | 9 | 27/27 | afdoi | PASS | PASS | PASS (8) | PASS | PASS | PASS | B | PASS |
| combobox | Pickers and menus | 200 | PASS | 8 | 30/30 | afdoi | PASS | PASS | PASS (7) | PASS | PASS | PASS | B | PASS |
| autocomplete | Pickers and menus | 200 | PASS | 9 | 27/27 | afdoi | PASS | PASS | PASS (8) | PASS | PASS | PASS | B | PASS |
| menu | Pickers and menus | 200 | PASS | 11 | 20/20 | ado | PASS | PASS | PASS (10) | PASS | PASS | PASS | B | PASS |
| context-menu | Pickers and menus | 200 | PASS | 6 | 15/15 | o | PASS | PASS | PASS (5), by a button | PASS | PASS | PASS | B | PASS |
| menubar | Pickers and menus | 200 | PASS | 4 | 17/17 | hafdo | PASS | PASS | PASS (3) | PASS | PASS | PASS | B | PASS |
| dialog | Overlays | 200 | PASS | 5 | 18/18 | o | PASS | PASS | PASS (5) | PASS | PASS | PASS | B+popup | PASS |
| alert-dialog | Overlays | 200 | PASS | 2 | 21/21 | hao | PASS | PASS | PASS (2) | PASS | PASS | PASS | B | PASS |
| drawer | Overlays | 200 | PASS | 5 | 18/18 | o | PASS | PASS | PASS (5) | PASS | PASS | PASS | B | PASS |
| popover | Overlays | 200 | PASS | 9 | 16/16 | o | PASS | PASS | PASS (9) | PASS | PASS | PASS | B | PASS |
| preview-card | Overlays | 200 | PASS | 4 | 17/17 | afo | PASS | PASS | PASS (4) | PASS | PASS | PASS | B | PARTIAL #105 |
| tooltip | Overlays | 200 | PASS | 7 | 14/14 | o | PASS | PASS | PASS (7) | PASS | PASS | PASS | B | PASS |
| toast | Overlays | 200 | PASS | 6 | 20/20 | hafo | PASS | PASS | PASS (6) | PASS | PASS | PASS | B | PASS |
| tabs | Navigation | 200 | PASS | 4 | 21/21 | hafdc | PASS | N/A | PASS (8) | PASS | PASS | PASS | B | PARTIAL #105 |
| navigation-menu | Navigation | 200 | PASS | 3 | 24/24 | hafoc | PASS | PASS | PASS (6) | PASS | PASS | PASS | B | PARTIAL #105, #106 |
| accordion | Navigation | 200 | PASS | 5 | 17/17 | hafdo | PASS | N/A | PASS (10) | PASS | PASS | PASS | B | PASS |
| collapsible | Navigation | 200 | PASS | 3 | 17/17 | hafdo | PASS | N/A | PASS (3) | PASS | PASS | PASS | B | PASS |
| avatar | Display | 200 | PASS | 3 | 12/13 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PARTIAL BF-49 |
| progress | Display | 200 | PASS | 4 | 15/15 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PASS |
| meter | Display | 200 | PASS | 3 | 15/15 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PASS |
| scroll-area | Display | 200 | PASS | 4 | 17/17 | haf | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PASS |
| separator | Display | 200 | PASS | 2 | 5/5 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PASS |
| card | Beyond | n/a | native+button+field | 10 | 23/23 | haf | PASS | N/A | PASS (7) | PASS | PASS | PASS | B | PASS |
| item | Beyond | n/a | native+avatar+button+menu | 12 | 27/27 | haf | PASS | via menu | PASS (4) | PASS | PASS | PASS | B | PASS |
| table | Beyond | 200 | native+checkbox+input+menu+button | 17 | 27/27 | hafoc | PASS | via menu | PASS (67) | PASS | PASS | PASS | B | PARTIAL #105 |
| badge | Beyond | n/a | native | 15 | 21/21 | haf | PASS | N/A | PASS (4) | PASS | PASS | PASS | B | PASS |
| kbd | Beyond | 200 | native+button+tooltip | 10 | 18/18 | – | PASS | N/A | PASS (3) | PASS | PASS | PASS | B | PASS |
| alert | Beyond | 200 | native | 13 | 18/18 | haf | PASS | N/A | PASS (5) | PASS | PASS | PASS | B | PASS |
| empty | Beyond | n/a | native+avatar+button | 6 | 25/25 | – | PASS | N/A | PASS (5) | PASS | PASS | PASS | B | PASS |
| skeleton | Beyond | 200 | native | 8 | 8/8 | – | PASS | N/A | N/A | PASS | PASS | PASS | B | PASS |
| spinner | Beyond | 200 | native+button | 8 | 14/14 | – | PASS | N/A | PASS (2) | PASS | PASS | PASS | B | PASS |
| breadcrumb | Beyond | 200 | native+menu | 9 | 14/14 | hafo | PASS | via menu | PASS (19) | PASS | PASS | PASS | B | PARTIAL #105, #106 |
| pagination | Beyond | 200 | native | 11 | 20/20 | hafdc | PASS | N/A | PASS (61) | PASS | PASS | PASS | B | PARTIAL #105 |
| button-group | Beyond | 200 | native+button+input+menu | 11 | 17/17 | hfo | PASS | via menu | PASS (26) | PASS | PASS | PASS | B | PASS |
| input-group | Beyond | 200 | native+button+field+input+menu | 15 | 11/11 | fdi | PASS | via menu | PASS (20) | PASS | PASS | PASS | B | PASS |
| textarea | Beyond | 200 | native+field | 9 | 5/5 | d | PASS | N/A | PASS (8) | PASS | PASS | PASS | B | PASS |
| native-select | Beyond | 200 | native+field | 8 | 4/4 | d | PASS | N/A | PARTIAL (7) | PASS | PASS | PASS | B | PARTIAL #106, native popup unverified |

- **Overall:** FAIL when a shown variant is broken, PARTIAL when a finding or a gap applies. Findings about the engine, the exports or the tests as a whole (BF-09, BF-16, BF-24, BF-34, BF-53), and #110 about the components `add` gives, are not marked per row. #105: in forced colors a held item does not show whether it was on, and the press on three kinds of links and buttons looks like hover. #106: a disabled Toolbar input looks editable, and so does the arrow of a disabled Native select, and a disabled trigger of a Navigation menu or menu button of a Breadcrumb looks enabled. A component used inside another one, such as a menu, button or input, is judged in its own row only.
- **Docs link:** HTTP status of the studio's link; n/a when there is none by design.
- **Composition:** PASS means the family's own Base UI parts are used without a wrapper; for the basics, the parts used.
- **Tokens with effect:** each token was changed and the computed style compared at rest, hovered, active, focused and open.
- **State CSS:** h hover, a active, f focus, d disabled, o open, c checked or selected, i invalid; a dash means none. Read-only is not a letter here: read-only controls have a dashed edge.
- **Light/dark:** colors change and text contrast passes in Fawn, Moss and Flint.
- **Portal/scope:** the popup takes the mode of `<body>`, as documented.
- **Keyboard:** real key events; the number is Tab stops, all with visible focus.
- **AX:** axe-core 4.14.1 (audit only) and Chrome's accessibility tree. Not a screen reader.
- **TSX:** identical to the example file, typechecks and bundles. **Standalone:** rendered with only `bambiui.css`.
- **Tests:** what CI covers today. B is variables, classes, jsdom render, visible size, typecheck and bundle; since S6-01 also the names, ids and focus of the examples in jsdom. In Chromium, since S6-05: ids, names and matching selectors for every variant with its popups open, and the main keys of every family with a Tab stop. Since S8-02 all 52 also run in Vite and Next.js projects, with plain CSS and Tailwind, where the CSS of five is compared with the studio. It does not cover other browsers or a screen reader.
