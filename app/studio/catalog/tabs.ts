import type { NativeComponent } from "../style/metadata.ts";

export const baseTabs: NativeComponent = {
  id: "tabs", name: "Tabs", category: "navigation", import: { from: "@base-ui/react/tabs", name: "Tabs" },
  parts: [
    { id: "root", export: "Root", parent: null, render: "element", attach: "className", fields: { gap: { kind: "token", ref: "spacing.md" } }, states: [] },
    {
      id: "list", export: "List", parent: "root", render: "element", attach: "className", fields: { gap: { kind: "token", ref: "spacing.sm" } },
      states: [{ id: "vertical", when: [{ kind: "attribute", name: "data-orientation", equals: "vertical" }], fields: { gap: { kind: "token", ref: "spacing.md" } } }],
    },
    {
      id: "tab", export: "Tab", parent: "list", render: "element", attach: "className",
      fields: {
        "background-color": { kind: "token", ref: "color.muted" }, color: { kind: "token", ref: "color.foreground" },
        "border-radius": { kind: "token", ref: "shape.sm" }, "padding-inline": { kind: "token", ref: "spacing.md" },
        "padding-block": { kind: "token", ref: "spacing.sm" }, "font-size": { kind: "token", ref: "typography.fontSize" },
      },
      states: [
        { id: "active", when: [{ kind: "attribute", name: "data-active" }], fields: {
          "background-color": { kind: "token", ref: "color.primary" }, color: { kind: "token", ref: "color.onPrimary" },
        } },
        { id: "disabled", when: [{ kind: "attribute", name: "data-disabled" }], fields: { opacity: { kind: "literal", value: 0.55 } } },
        { id: "focus-visible", when: [{ kind: "pseudo", name: "focus-visible" }], fields: {
          "outline-color": { kind: "token", ref: "color.primary" }, "outline-width": { kind: "literal", value: 2, unit: "px" },
          "outline-offset": { kind: "literal", value: 2, unit: "px" },
        } },
      ],
    },
    {
      id: "panel", export: "Panel", parent: "root", render: "element", attach: "className",
      fields: { "background-color": { kind: "token", ref: "color.background" }, color: { kind: "token", ref: "color.foreground" }, "padding-inline": { kind: "token", ref: "spacing.md" } }, states: [],
    },
  ],
  props: [
    { part: "root", name: "orientation", kind: "enum", choices: ["horizontal", "vertical"], control: { label: "Tab orientation", default: "horizontal" } },
    { part: "list", name: "activateOnFocus", kind: "boolean", control: { label: "Activate tabs on focus", default: false } },
  ],
  cssVariables: [], portal: null, binding: "base-tabs",
  structural: ["Lay out the tab list using its native orientation attribute and keep the focus outline visible."],
  example: "Use native Root, List, Tab and Panel with matching values and an accessible tablist name.",
  unsupported: ["Optional Indicator positioning, controlled selection and custom panel transitions are not part of this specimen."],
  evidence: { docs: "https://base-ui.com/react/components/tabs.md", types: [
    "@base-ui/react/tabs/index.d.mts", "@base-ui/react/tabs/list/TabsListDataAttributes.d.ts", "@base-ui/react/tabs/tab/TabsTabDataAttributes.d.ts",
  ] },
};
