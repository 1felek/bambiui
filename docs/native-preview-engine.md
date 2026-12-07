# Generic native preview host (#9)

[PR #29](https://github.com/1felek/bambiui/pull/29) merged at `b452145140c224d0aa063307f59373f3379d09f1`, tree-identical to reviewed head `c2191d5ad2d2d183274b748ad4fc78626ec00914`. [Merged-main native CI passed](https://github.com/1felek/bambiui/actions/runs/47590955798) before #9. Pins remain Base UI `@base-ui/react@1.8.0` and Radix Primitives `radix-ui@1.8.2`.

## Internal host and bindings

`/architecture-preview` is a static-exported, unlinked, `noindex` engineering route. It discovers usable entries from the validated [generated metadata](../app/studio/catalog/generated/metadata.json) and the explicit binding table, not from the [inventory](../app/studio/catalog/generated/inventory.json). It is not an authentication boundary or a supported Studio surface. The MVP is Base UI-only; Radix specimens remain internal regressions and are not exposed by the public Studio. The cards expose temporary mount and mode controls; the separate isolation fixture exercises authored snapshots, not a component-specific editor. All displayed interaction state is live native state. There are no synthetic state fixtures and no authored fake native attributes.

- `app/studio/preview/catalog.ts` validates `metadata.json` with `validateNativeMetadata()` and registers trusted function components keyed by `(library, binding)`. `availableNativePreviews()` intersects those inputs. `resolveNativePreview()` reports missing metadata, missing binding or a mismatch in class targets/portal requirements. Neither path evaluates metadata as code.
- `NativePreview` consumes a validated metadata snapshot plus a foundation, override document, library/component selection and mode. It calls `createStyleEngine()`, `resolveFoundation()`, `emitScopedCss()` and `nativePartAttributes()`; the emitted editable stylesheet is the same output that export can consume. Discovery uses `getStyleCapabilities()` without inventing an editor schema. Native state survives mode, foundation and override changes but resets on explicit specimen unmount.
- `nativeBinding(library, binding, parts, portal, View)` validates registered IDs and restricts `part()` calls in TypeScript to the binding's part list. The host applies shared CSS and supplies `part(partId, structuralClass?)` and `portal`. Spread the returned props directly onto an actual native class target. The binding owns native props, accessible composition, mount/open behavior and functional structure. It must not compute tokens or use inline styles to override editable properties.
- Base UI shares its scoped functional rules (`base-structure.ts`) with [standalone export](export-contract.md). The internal Radix specimens still use `structure.module.css`. Both attach structure through the native bindings and use native state attributes for functional placement only. Dialog positioning, switch alignment, radio option layout, and outline style remain structural; authored colors, dimensions and outline longhands remain in shared editable CSS. The transitional global disabled-button opacity excludes marked native targets so it cannot win over authored opacity; its cursor behavior and the retained controls are unchanged.

For example, the Switch binding attaches the resolved style props without wrapping the native state model:

```tsx
import { Switch } from "@base-ui/react/switch";
import { nativeBinding, type NativeBindingProps } from "./binding";

function SwitchExample({ part }: NativeBindingProps<"root" | "thumb">) {
  return (
    <Switch.Root {...part("root")} aria-label="Notifications" name="notifications" value="enabled">
      <Switch.Thumb {...part("thumb")} />
    </Switch.Root>
  );
}
const example = nativeBinding("base-ui", "base-switch", ["root", "thumb"], false, SwitchExample);
```

The actual bound Switch specimens also supply structural classes; see `base-bindings.tsx` and `radix-bindings.tsx` for complete working native examples. `NativePreview` is internal, not a native wrapper API for consumers.

## Scope, portals and accessibility

The host encodes React `useId()` injectively into the engine's bounded CSS identifier grammar; it neither normalizes away punctuation/case nor uses a mutable counter. The same React tree and root prefix are required for hydration. For multiple separately hydrated React roots in one document, their owner must configure distinct React `identifierPrefix` values compatible with the 48-character style-ID limit. Each target receives mode and scope directly; nested instances cannot be matched by an ancestor's scope through a descendant selector. Ordinary CSS inheritance still applies.

A portal-enabled specimen renders an empty scoped container on the server. A callback ref supplies the connected DOM container after commit. Both Dialog bindings conditionally include their native portal only once that element is available and always pass it as `container`; there is no implicit `body` fallback. Scope and mode are placed directly on portaled class targets and update in place. The binding preserves native open/close, accessible title/description, focus containment, dismissal and restoration. React removes the container on unmount. Changing the selected family remounts its composition rather than reusing interaction state across families. No persistence, legacy storage, route rewrite, or deployment behavior changes. A native-CI regression run exposed a timing race with the recovery return link's automatic Next.js route prefetch during capture. The return link disables prefetch; explicit navigation, raw capture and the no-network assertions remain unchanged.

## Probes and extension

Both libraries have live Switch, Accordion, and Dialog specimens. Base UI Accordion uses `Panel` and `data-panel-open`; Radix uses `Content` and `data-state`, and its Arrow keys navigate triggers. Dialogs retain each library's actual structure: Base UI `Backdrop`/`Viewport`/`Popup`, Radix `Overlay`/`Content`. Switch uses each library's actual state attributes and named form behavior.

Base UI [Radio Group](https://base-ui.com/react/components/radio-group.md) proves a new compound family can integrate through descriptors, bindings and structure. Its direct `RadioGroup` and companion `Radio.Root` / `Radio.Indicator` are different named imports. The current v1 validator still accepts existing single-import documents unchanged. Older strict validators will reject the new optional fields. `import` remains primary; at most eight optional `imports` have a unique `id` and unique `(from, name)` within the descriptor and must resolve within the pinned library; a part's optional `importId` selects one. Export names are unique within each import, `export: null` supplies one direct part for that import, and dangling, duplicate, reused or unused import references are rejected. No inference or runtime import resolution is done by the renderer. The catalog pipeline verifies companion namespaces and evidence against classified package exports. The generic style engine and preview host do not branch on Radio Group.

The native composition marks the group, each item and its indicator using both imports, passes `name="speed"`, and binds the visible labels. The browser uses real Arrow navigation to change selection; `FormData` observes the native input. The disabled value is not selected, and the checked dot uses the shared style engine.

## Verification, coverage and handoff

`pnpm test:native-preview` runs the exported route with disposable Chromium and loopback serving after `pnpm build`; set `CHROME_PATH` on non-default installations. The suite checks static HTML and hydration scope IDs, both libraries' native controls and computed styles, explicit dialog containers, focus containment/restoration, keyboard dismissal, mode updates and portal cleanup, and three independent scopes including a nested instance sharing a component family. The native bindings do not prove full inspector/export parity, cross-browser/mobile behavior, manual accessibility, or complete style-field coverage. `preview-ready` means the reviewed metadata, binding and native browser evidence are in place, not that the component is fully accepted. See the [current coverage table](catalog-pipeline.md#what-is-inventoried).

See the [Sprint 2 acceptance candidate](sprint-2-acceptance.md) for exact-head re-verification and the Base UI-only Sprint 3 handoff. Use the same catalog lookup and scoped emitter for Base UI preview and export; keep native props and temporary interaction state separate from authored styles. Keep real native evidence separate from any labeled synthetic Matrix fixtures. Do not infer a universal component API or supported catalog completion from these specimens. [#15 adds Tabs](sprint-3-acceptance.md#tabs-extension) using the same host.
