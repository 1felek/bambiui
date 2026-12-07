# Anatomy matrix and style inspector (#12)

In `/studio`, choose a preview-ready Base UI specimen, then a part and state in the anatomy matrix. Choose one of that target’s style properties and an override scope. Apply a literal or foundation token, then interact with the live specimen to see the result. The foundation editors and preview mode remain in the same workspace. Five families are preview-ready; 32 are discovered-only and unavailable for customization. None is fully accepted.

## Metadata and controls

The matrix traverses the validated descriptor’s logical parent relationships and labels the native exports, including companion imports. Context and portal parts are not editable DOM targets; structural elements and states without appearance capabilities show an empty inspector. Each editable state lists its own field capabilities, not capabilities inherited from Base. State conditions are descriptive; selecting a state does not force it onto the specimen. There are no synthetic visual states in the product. The only fixture added here is an explicitly synthetic descriptor in the unit tests.

Controls are generated from the selected field’s registry policy: bounded numeric drafts, permitted length units, colors, and fixed choices for border styles and font families. Token options enumerate foundation references and use the same category policy as the validator. Token readouts use the foundation resolver. Neither arbitrary CSS nor arbitrary selectors are accepted. Native-only layout, motion, prop combinations and unsupported parts remain outside the editor.

## Resolution, history and persistence

The inspector reads both modes from `createStyleEngine().resolveComponent()`. For the same part, state and field the order is **mode-specific override → all-mode override → metadata default → no declaration**. The readout identifies the winning source in each mode, separately from the exact authored override in each of the three scopes. A declaration is not a prediction of computed style: native state, overlapping rules, cascade and inheritance still apply. An all-mode token resolves in the actual target mode.

Apply validates the complete value and commits through the existing workspace session; Escape discards a draft. Reset removes only the selected exact override and exposes the next applicable declaration. Each successful Apply or Reset participates in workspace undo/redo, without remounting the preview. Inspector selection and drafts are temporary. The same `bambiui.studio.workspace.v1` document, storage key, failure handling and JSON format are used without migration. No legacy keys or recovery routes are changed.

## Extension and #13 handoff

Reconcile a family with the pinned package, add or update reviewed metadata and a native specimen binding, regenerate the catalog, and verify the native behavior. The matrix and controls consume the new descriptor without family-specific branches. The unit fixture demonstrates a new context, child, state and field capability without adding a production native binding. Browser smoke covers Switch, Accordion, Dialog, Radio Group and Tabs, including scoped portal styling and focus restoration. This is not full catalog, manual accessibility or consumer acceptance.

The [native playground](native-playground.md) adds temporary native prop controls through the existing specimen host, separate from the inspector’s authored style overrides. [Standalone CSS and native TSX delivery](export-contract.md) uses the same shared resolver and scope contract.
