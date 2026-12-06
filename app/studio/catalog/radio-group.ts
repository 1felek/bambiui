import type { NativeComponent, NativeState } from "../style/metadata.ts";

const length = (value: number) => ({ kind: "literal", value, unit: "px" } as const);
const state = (id: string, fields: NativeState["fields"] = {}): NativeState => ({ id, when: [{ kind: "attribute", name: `data-${id}` }], fields });

export const baseRadioGroup: NativeComponent = {
  id: "radio-group", name: "Radio Group", category: "inputs",
  import: { from: "@base-ui/react/radio-group", name: "RadioGroup" },
  imports: [{ id: "radio", from: "@base-ui/react/radio", name: "Radio" }],
  parts: [
    { id: "group", export: null, parent: null, render: "element", attach: "className", fields: { gap: { kind: "token", ref: "spacing.md" } }, states: [] },
    {
      id: "item", importId: "radio", export: "Root", parent: "group", render: "element", attach: "className",
      fields: {
        "background-color": { kind: "token", ref: "color.background" }, "border-color": { kind: "token", ref: "color.border" },
        "border-width": length(1), "border-style": { kind: "literal", value: "solid" }, "border-radius": { kind: "literal", value: 50, unit: "%" },
        width: length(22), height: length(22),
      },
      states: [state("checked", { "background-color": { kind: "token", ref: "color.primary" } }), state("unchecked"), {
        id: "focus-visible", when: [{ kind: "pseudo", name: "focus-visible" }],
        fields: { "outline-color": { kind: "token", ref: "color.primary" }, "outline-width": length(2), "outline-offset": length(2) },
      }, state("disabled", { opacity: { kind: "literal", value: 0.55 } })],
    },
    {
      id: "indicator", importId: "radio", export: "Indicator", parent: "item", render: "element", attach: "className",
      fields: { width: length(8), height: length(8), "border-radius": { kind: "literal", value: 50, unit: "%" } },
      states: [state("checked", { "background-color": { kind: "token", ref: "color.onPrimary" } })],
    },
  ],
  props: [
    { part: "group", kind: "string", name: "name" },
    { part: "group", kind: "boolean", name: "readOnly", control: { label: "Read-only radio group", default: false } },
    { part: "group", kind: "boolean", name: "disabled", control: { label: "Disable radio group", default: false } },
    { part: "item", kind: "boolean", name: "disabled" },
  ],
  cssVariables: [], portal: null, binding: "base-radio-group",
  structural: ["Use a gap-consuming group layout, associate visible option labels, and center the native indicator without styling hidden inputs.", "Provide a solid focus-visible outline style."],
  example: "Compose a named RadioGroup with Radio.Root and Radio.Indicator from the companion import in a form.",
  unsupported: ["No style editor for hidden inputs, selection policy, or custom keyboard behavior."],
  evidence: {
    docs: "https://base-ui.com/react/components/radio-group.md",
    types: ["@base-ui/react/radio-group/index.d.mts", "@base-ui/react/radio/index.d.mts", "@base-ui/react/radio/root/RadioRootDataAttributes.d.ts", "@base-ui/react/radio/indicator/RadioIndicatorDataAttributes.d.ts"],
  },
};
