import { type FieldCapabilities, type StyleValue } from "../style/fields.ts";
import { nativeMetadataFormat, type NativeComponent, type NativeMetadataDocument, type NativePart, type NativeState, type StateCondition } from "../style/metadata.ts";
import { nativeLibraryPins } from "./pins.ts";
import { baseRadioGroup } from "./radio-group.ts";
import { baseTabs } from "./tabs.ts";

const token = <R extends Extract<StyleValue, { kind: "token" }>["ref"]>(ref: R) => ({ kind: "token", ref } as const);
const px = (value: number) => ({ kind: "literal", value, unit: "px" } as const);
const literal = <V extends number | string>(value: V) => ({ kind: "literal", value } as const);
const literalRadius = px(24);
const attr = (name: string, equals?: string): StateCondition => equals === undefined ? { kind: "attribute", name } : { kind: "attribute", name, equals };
const pseudo = (name: Extract<StateCondition, { kind: "pseudo" }>["name"]): StateCondition => ({ kind: "pseudo", name });
const state = (id: string, condition: StateCondition, fields: FieldCapabilities = {}): NativeState => ({ id, when: [condition], fields });
const element = (id: string, exported: string, parent: string | null, fields: FieldCapabilities = {}, states: readonly NativeState[] = []): NativePart =>
  ({ id, export: exported, parent, render: "element", attach: "className", fields, states });
const structure = (id: string, exported: string, parent: string | null, render: "context" | "portal"): NativePart =>
  ({ id, export: exported, parent, render, attach: "none", fields: {}, states: [] });

const focus = state("focus-visible", pseudo("focus-visible"), {
  "outline-color": token("color.primary"), "outline-width": px(2), "outline-offset": px(2),
});
const disabled = state("disabled", attr("data-disabled"), { opacity: literal(0.55) });
const button: FieldCapabilities = {
  "background-color": token("color.muted"), color: token("color.foreground"),
  "font-family": token("typography.fontFamily"), "font-size": token("typography.fontSize"),
  "border-radius": token("shape.sm"), "padding-block": token("spacing.sm"), "padding-inline": token("spacing.md"),
};
const accordionSurface: FieldCapabilities = {
  color: token("color.foreground"), "background-color": token("color.background"),
};
const checkAppearance: FieldCapabilities = {
  width: px(44), height: px(24), "background-color": token("color.border"), "border-radius": literalRadius,
};
const checkOn: FieldCapabilities = { "background-color": token("color.primary") };
const thumb: FieldCapabilities = { width: px(18), height: px(18), "border-radius": literalRadius, "background-color": token("color.background") };
const popup: FieldCapabilities = {
  ...accordionSurface, "border-radius": token("shape.md"), "padding-block": token("spacing.lg"),
  "padding-inline": token("spacing.lg"), "max-width": px(480),
};
const backdrop: FieldCapabilities = { "background-color": literal("#000000"), opacity: literal(0.45) };

const baseSwitch: NativeComponent = {
  id: "switch", name: "Switch", category: "inputs", import: { from: "@base-ui/react/switch", name: "Switch" },
  parts: [
    element("root", "Root", null, checkAppearance, [state("checked", attr("data-checked"), checkOn), state("unchecked", attr("data-unchecked")), focus, disabled]),
    element("thumb", "Thumb", "root", thumb, [state("checked", attr("data-checked"), { "background-color": token("color.onPrimary") }), state("unchecked", attr("data-unchecked"))]),
  ],
  props: [
    { part: "root", name: "defaultChecked", kind: "boolean" },
    { part: "root", name: "disabled", kind: "boolean", control: { label: "Disable notifications switch", default: false } },
    { part: "root", name: "name", kind: "string", control: { label: "Notifications form field name", default: "notifications" } },
    { part: "root", name: "readOnly", kind: "boolean", control: { label: "Read-only notifications switch", default: false } },
  ],
  cssVariables: [], portal: null, binding: "base-switch",
  structural: ["Provide track/thumb alignment and checked thumb travel without styling the internal form input.", "Provide a solid :focus-visible outline style without replacing the editable outline longhands."],
  example: "Show an accessible name and a named switch in a form.", unsupported: ["Internal input and event handlers are not editable style targets."],
  evidence: { docs: "https://base-ui.com/react/components/switch.md", types: ["@base-ui/react/switch/index.d.mts", "@base-ui/react/switch/root/SwitchRootDataAttributes.d.ts", "@base-ui/react/switch/thumb/SwitchThumbDataAttributes.d.ts"] },
};

const radixSwitch: NativeComponent = {
  id: "switch", name: "Switch", category: "inputs", import: { from: "radix-ui", name: "Switch" },
  parts: [
    element("root", "Root", null, checkAppearance, [state("checked", attr("data-state", "checked"), checkOn), state("unchecked", attr("data-state", "unchecked")), focus, disabled]),
    element("thumb", "Thumb", "root", thumb, [state("checked", attr("data-state", "checked"), { "background-color": token("color.onPrimary") }), state("unchecked", attr("data-state", "unchecked"))]),
  ],
  props: [{ part: "root", name: "defaultChecked", kind: "boolean" }, { part: "root", name: "disabled", kind: "boolean" }, { part: "root", name: "name", kind: "string" }],
  cssVariables: [], portal: null, binding: "radix-switch",
  structural: ["Provide track/thumb alignment and checked thumb travel. Preserve the native form integration.", "Provide a solid :focus-visible outline style without replacing the editable outline longhands."],
  example: "Show an accessible name and a named switch in a form.", unsupported: ["Internal form input and asChild substitution are not style controls."],
  evidence: { docs: "https://www.radix-ui.com/primitives/docs/components/switch", types: ["radix-ui/dist/index.d.mts", "@radix-ui/react-switch/dist/index.d.mts"] },
};

const baseAccordion: NativeComponent = {
  id: "accordion", name: "Accordion", category: "disclosure", import: { from: "@base-ui/react/accordion", name: "Accordion" },
  parts: [
    element("root", "Root", null, { gap: token("spacing.sm") }),
    element("item", "Item", "root", { "border-color": token("color.border"), "border-width": px(1), "border-style": literal("solid") }, [state("open", attr("data-open"))]),
    element("header", "Header", "item"),
    element("trigger", "Trigger", "header", button, [state("open", attr("data-panel-open"), { "background-color": token("color.background") }), focus, disabled]),
    element("panel", "Panel", "item", { ...accordionSurface, "padding-inline": token("spacing.md") }, [state("open", attr("data-open"), { "padding-block": token("spacing.sm") })]),
  ],
  props: [
    { part: "root", name: "multiple", kind: "boolean", control: { label: "Allow multiple panels", default: false } },
    { part: "root", name: "disabled", kind: "boolean", control: { label: "Disable accordion", default: false } },
    { part: "panel", name: "keepMounted", kind: "boolean" },
  ],
  cssVariables: [
    { part: "panel", name: "--accordion-panel-height", purpose: "Measured panel height for native transition styling." },
    { part: "panel", name: "--accordion-panel-width", purpose: "Measured panel width for native transition styling." },
  ],
  portal: null, binding: "base-accordion",
  structural: ["Use a layout that consumes Root gap; preserve Header/Trigger and the native Panel open and mount behavior."],
  example: "Show two native items with headings and panels.", unsupported: ["No editable disclosure animation, height animation or roving-focus shim."],
  evidence: { docs: "https://base-ui.com/react/components/accordion.md", types: ["@base-ui/react/accordion/index.d.mts", "@base-ui/react/accordion/item/AccordionItemDataAttributes.d.ts", "@base-ui/react/accordion/trigger/AccordionTriggerDataAttributes.d.ts", "@base-ui/react/accordion/panel/AccordionPanelDataAttributes.d.ts", "@base-ui/react/accordion/panel/AccordionPanelCssVars.d.ts"] },
};

const radixOpen = attr("data-state", "open");
const radixClosed = attr("data-state", "closed");
const radixAccordion: NativeComponent = {
  id: "accordion", name: "Accordion", category: "disclosure", import: { from: "radix-ui", name: "Accordion" },
  parts: [
    element("root", "Root", null, { gap: token("spacing.sm") }),
    element("item", "Item", "root", { "border-color": token("color.border"), "border-width": px(1), "border-style": literal("solid") }, [state("open", radixOpen), state("closed", radixClosed)]),
    element("header", "Header", "item"),
    element("trigger", "Trigger", "header", button, [state("open", radixOpen, { "background-color": token("color.background") }), state("closed", radixClosed), focus, disabled]),
    element("content", "Content", "item", { ...accordionSurface, "padding-inline": token("spacing.md") }, [state("open", radixOpen, { "padding-block": token("spacing.sm") }), state("closed", radixClosed)]),
  ],
  props: [{ part: "root", name: "type", kind: "enum", choices: ["single", "multiple"] }, { part: "root", name: "disabled", kind: "boolean" }],
  cssVariables: [
    { part: "content", name: "--radix-accordion-content-height", purpose: "Measured content height for native transition styling." },
    { part: "content", name: "--radix-accordion-content-width", purpose: "Measured content width for native transition styling." },
  ],
  portal: null, binding: "radix-accordion",
  structural: ["Use a layout that consumes Root gap. Keep Root type and native navigation, and leave Content mount behavior to Radix."],
  example: "Show two headed items and the native Root type prop.", unsupported: ["No editable disclosure animation or polymorphic asChild substitution."],
  evidence: { docs: "https://www.radix-ui.com/primitives/docs/components/accordion", types: ["radix-ui/dist/index.d.mts", "@radix-ui/react-accordion/dist/index.d.mts"] },
};

const textFields: FieldCapabilities = { color: token("color.foreground"), "font-family": token("typography.fontFamily"), "line-height": token("typography.lineHeight") };
const baseDialog: NativeComponent = {
  id: "dialog", name: "Dialog", category: "overlays", import: { from: "@base-ui/react/dialog", name: "Dialog" },
  parts: [
    structure("root", "Root", null, "context"),
    element("trigger", "Trigger", "root", button, [state("open", attr("data-popup-open"), { "background-color": token("color.background") }), focus, disabled]),
    structure("portal", "Portal", "root", "portal"),
    element("backdrop", "Backdrop", "portal", backdrop, [state("open", attr("data-open")), state("closed", attr("data-closed"))]),
    { ...element("viewport", "Viewport", "portal"), attach: "none" },
    element("popup", "Popup", "viewport", popup, [state("open", attr("data-open"), { "border-color": null }), state("closed", attr("data-closed"))]),
    element("title", "Title", "popup", { ...textFields, "font-weight": literal(650) }),
    element("description", "Description", "popup", textFields),
    element("close", "Close", "popup", button, [focus]),
  ],
  props: [
    { part: "root", name: "defaultOpen", kind: "boolean" },
    { part: "root", name: "disablePointerDismissal", kind: "boolean", control: { label: "Prevent outside-click dismissal", default: false } },
    { part: "portal", name: "keepMounted", kind: "boolean" },
  ],
  cssVariables: [{ part: "popup", name: "--nested-dialogs", purpose: "Native nested dialog count, not authored style data." }],
  portal: { part: "portal", containerProp: "container" }, binding: "base-dialog",
  structural: ["Place Backdrop and Viewport in the scoped portal. Own positioning, z-index and scroll layout in structural CSS.", "Preserve Base UI modal focus behavior and include a native Close."],
  example: "Show Trigger, a scoped Portal, Backdrop, Viewport, Popup, Title, Description and Close.",
  unsupported: ["Portal wrapper, positioning, modal focus and dismissal are not editable styles."],
  evidence: { docs: "https://base-ui.com/react/components/dialog.md", types: ["@base-ui/react/dialog/index.d.mts", "@base-ui/react/dialog/portal/DialogPortal.d.ts", "@base-ui/react/dialog/backdrop/DialogBackdropDataAttributes.d.ts", "@base-ui/react/dialog/trigger/DialogTriggerDataAttributes.d.ts", "@base-ui/react/dialog/popup/DialogPopupDataAttributes.d.ts", "@base-ui/react/dialog/popup/DialogPopupCssVars.d.ts"] },
};

const radixDialog: NativeComponent = {
  id: "dialog", name: "Dialog", category: "overlays", import: { from: "radix-ui", name: "Dialog" },
  parts: [
    structure("root", "Root", null, "context"),
    element("trigger", "Trigger", "root", button, [state("open", radixOpen, { "background-color": token("color.background") }), state("closed", radixClosed), focus]),
    structure("portal", "Portal", "root", "portal"),
    element("overlay", "Overlay", "portal", backdrop, [state("open", radixOpen), state("closed", radixClosed)]),
    element("content", "Content", "portal", popup, [state("open", radixOpen, { "border-color": null }), state("closed", radixClosed)]),
    element("title", "Title", "content", { ...textFields, "font-weight": literal(650) }),
    element("description", "Description", "content", textFields),
    element("close", "Close", "content", button, [focus]),
  ],
  props: [{ part: "root", name: "defaultOpen", kind: "boolean" }, { part: "root", name: "modal", kind: "boolean" }],
  cssVariables: [], portal: { part: "portal", containerProp: "container" }, binding: "radix-dialog",
  structural: ["Place Overlay and Content in the scoped portal. Own positioning and stacking in structural CSS; preserve Radix focus and dismissal."],
  example: "Show Trigger, scoped Portal, Overlay, Content, Title, Description and Close.",
  unsupported: ["No class on Root or Portal. Polymorphic substitution, positioning and behavior are not editable styles."],
  evidence: { docs: "https://www.radix-ui.com/primitives/docs/components/dialog", types: ["radix-ui/dist/index.d.mts", "@radix-ui/react-dialog/dist/index.d.mts"] },
};

export const architectureProbeMetadata: NativeMetadataDocument = {
  format: nativeMetadataFormat, version: 1,
  libraries: [
    { id: "base-ui", ...nativeLibraryPins["base-ui"], components: [baseSwitch, baseAccordion, baseDialog, baseRadioGroup, baseTabs] },
    { id: "radix-primitives", ...nativeLibraryPins["radix-primitives"], components: [radixSwitch, radixAccordion, radixDialog] },
  ],
};
