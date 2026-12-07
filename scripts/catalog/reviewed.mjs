// Reviewed against official component indexes and the installed packages; no network at generation time.
const baseDocs = "https://base-ui.com/react";
const radixDocs = "https://www.radix-ui.com/primitives/docs";
const entries = (base, rows) => rows.map(([id, name, slug = id, path = id]) => ({
  id, name, path, docs: `${base}/components/${slug}${base === baseDocs ? ".md" : ""}`, classification: "eligible",
}));
const excluded = (path, name, classification, reason, docs, family) => ({ id: path.replaceAll("/", "-"), path, name, classification, reason, docs, ...(family ? { family } : {}) });

export const reviewedInventory = {
  "base-ui": {
    version: "1.8.0",
    sources: ["https://base-ui.com/llms.txt", `${baseDocs}/overview/releases/v1-8-0.md`],
    entries: [
      ...entries(baseDocs, [
        ["accordion", "Accordion"], ["alert-dialog", "AlertDialog"], ["autocomplete", "Autocomplete"], ["avatar", "Avatar"],
        ["button", "Button"], ["checkbox", "Checkbox"], ["checkbox-group", "CheckboxGroup"], ["collapsible", "Collapsible"],
        ["combobox", "Combobox"], ["context-menu", "ContextMenu"], ["dialog", "Dialog"], ["drawer", "Drawer"],
        ["field", "Field"], ["fieldset", "Fieldset"], ["form", "Form"], ["input", "Input"], ["menu", "Menu"], ["menubar", "Menubar"],
        ["meter", "Meter"], ["navigation-menu", "NavigationMenu"], ["number-field", "NumberField"], ["otp-field", "OTPField"],
        ["popover", "Popover"], ["preview-card", "PreviewCard"], ["progress", "Progress"], ["radio-group", "RadioGroup"],
        ["scroll-area", "ScrollArea"], ["select", "Select"], ["separator", "Separator"], ["slider", "Slider"], ["switch", "Switch"],
        ["tabs", "Tabs"], ["toast", "Toast"], ["toggle", "Toggle"], ["toggle-group", "ToggleGroup"], ["toolbar", "Toolbar"], ["tooltip", "Tooltip"],
      ]),
      excluded("radio", "Radio", "compound-part", "Radio.Root and Radio.Indicator are documented under Radio Group, not a standalone family.", `${baseDocs}/components/radio-group.md`, "radio-group"),
      excluded("csp-provider", "CSPProvider", "provider", "Configures CSP, not visual appearance.", `${baseDocs}/utils/csp-provider.md`),
      excluded("direction-provider", "DirectionProvider", "provider", "Provides direction context, not a visual family.", `${baseDocs}/utils/direction-provider.md`),
      excluded("merge-props", "mergeProps", "utility", "Merges React props without a visual target.", `${baseDocs}/utils/merge-props.md`),
      excluded("use-render", "useRender", "hook", "Composition hook, not a visual family.", `${baseDocs}/utils/use-render.md`),
      excluded("unstable-use-media-query", "useMediaQuery", "experimental", "The public subpath is marked unstable and exports a hook.", null),
      excluded("types", null, "types-only", "Package type entry; no visual family.", null),
    ],
  },
  "radix-primitives": {
    version: "1.8.2",
    sources: [`${radixDocs}/overview/introduction`, `${radixDocs}/overview/releases`],
    entries: [
      ...entries(radixDocs, [
        ["accordion", "Accordion"], ["alert-dialog", "AlertDialog"], ["aspect-ratio", "AspectRatio"], ["avatar", "Avatar"],
        ["checkbox", "Checkbox"], ["collapsible", "Collapsible"], ["context-menu", "ContextMenu"], ["dialog", "Dialog"],
        ["dropdown-menu", "DropdownMenu"], ["form", "Form"], ["hover-card", "HoverCard"], ["label", "Label"], ["menubar", "Menubar"],
        ["navigation-menu", "NavigationMenu"], ["popover", "Popover"], ["progress", "Progress"], ["radio-group", "RadioGroup"],
        ["scroll-area", "ScrollArea"], ["select", "Select"], ["separator", "Separator"], ["slider", "Slider"], ["switch", "Switch"],
        ["tabs", "Tabs"], ["toast", "Toast"], ["toggle", "Toggle"], ["toggle-group", "ToggleGroup"], ["toolbar", "Toolbar"], ["tooltip", "Tooltip"],
      ]),
      excluded("accessible-icon", "AccessibleIcon", "utility", "Utility for providing an accessible icon name, not the visual icon itself.", `${radixDocs}/utilities/accessible-icon`),
      excluded("direction", "Direction", "provider", "Provides text direction, not a visual family.", `${radixDocs}/utilities/direction-provider`),
      excluded("portal", "Portal", "utility", "Rendering/placement infrastructure, not an independent styling family.", `${radixDocs}/utilities/portal`),
      excluded("slot", "Slot", "utility", "Prop merging and composition infrastructure.", `${radixDocs}/utilities/slot`),
      excluded("visually-hidden", "VisuallyHidden", "utility", "Accessibility helper deliberately hidden visually.", `${radixDocs}/utilities/visually-hidden`),
      excluded("unstable/one-time-password-field", "unstable_OneTimePasswordField", "experimental", "Umbrella namespace and subpath are both explicitly unstable.", `${radixDocs}/components/one-time-password-field`),
      excluded("unstable/password-toggle-field", "unstable_PasswordToggleField", "experimental", "Umbrella namespace and subpath are both explicitly unstable.", `${radixDocs}/components/password-toggle-field`),
      excluded("internal", null, "internal", "Radix internal aggregate, reachable via wildcard but not public visual families.", null),
    ],
  },
};

// Independent observations recorded from the official API reference pages. Values are
// same-element native attributes, CSS variables, or the portal container prop, not CSS strings.
export const probeEvidence = {
  "base-ui/accordion": {
    parts: ["Header", "Item", "Panel", "Root", "Trigger"],
    targets: ["Header", "Item", "Panel", "Root", "Trigger"],
    attributes: { Item: ["open:data-open"], Panel: ["open:data-open"], Trigger: ["disabled:data-disabled", "open:data-panel-open"] },
    variables: { Panel: ["--accordion-panel-height", "--accordion-panel-width"] },
  },
  "base-ui/dialog": {
    parts: ["Backdrop", "Close", "Description", "Popup", "Portal", "Root", "Title", "Trigger", "Viewport"],
    targets: ["Backdrop", "Close", "Description", "Popup", "Title", "Trigger"],
    attributes: { Backdrop: ["closed:data-closed", "open:data-open"], Popup: ["closed:data-closed", "open:data-open"], Trigger: ["disabled:data-disabled", "open:data-popup-open"] },
    variables: { Popup: ["--nested-dialogs"] }, portal: "Portal.container",
  },
  "base-ui/radio-group": {
    parts: ["RadioGroup", "radio.Root", "radio.Indicator"],
    targets: ["RadioGroup", "radio.Root", "radio.Indicator"],
    attributes: { "radio.Root": ["checked:data-checked", "disabled:data-disabled", "unchecked:data-unchecked"], "radio.Indicator": ["checked:data-checked"] },
  },
  "base-ui/switch": {
    parts: ["Root", "Thumb"],
    targets: ["Root", "Thumb"],
    attributes: { Root: ["checked:data-checked", "disabled:data-disabled", "unchecked:data-unchecked"], Thumb: ["checked:data-checked", "unchecked:data-unchecked"] },
  },
  "base-ui/tabs": {
    parts: ["Root", "List", "Tab", "Panel"],
    targets: ["Root", "List", "Tab", "Panel"],
    attributes: { List: ["vertical:data-orientation=vertical"], Tab: ["active:data-active", "disabled:data-disabled"] },
  },
  "radix-primitives/accordion": {
    parts: ["Content", "Header", "Item", "Root", "Trigger"],
    targets: ["Content", "Header", "Item", "Root", "Trigger"],
    attributes: { Content: ["closed:data-state=closed", "open:data-state=open"], Item: ["closed:data-state=closed", "open:data-state=open"], Trigger: ["disabled:data-disabled", "closed:data-state=closed", "open:data-state=open"] },
    variables: { Content: ["--radix-accordion-content-height", "--radix-accordion-content-width"] },
  },
  "radix-primitives/dialog": {
    parts: ["Close", "Content", "Description", "Overlay", "Portal", "Root", "Title", "Trigger"],
    targets: ["Close", "Content", "Description", "Overlay", "Title", "Trigger"],
    attributes: { Content: ["closed:data-state=closed", "open:data-state=open"], Overlay: ["closed:data-state=closed", "open:data-state=open"], Trigger: ["closed:data-state=closed", "open:data-state=open"] },
    portal: "Portal.container",
  },
  "radix-primitives/switch": {
    parts: ["Root", "Thumb"],
    targets: ["Root", "Thumb"],
    attributes: { Root: ["disabled:data-disabled", "checked:data-state=checked", "unchecked:data-state=unchecked"], Thumb: ["checked:data-state=checked", "unchecked:data-state=unchecked"] },
  },
};

// These entries have live binding, native interaction and computed-style coverage.
export const previewPromotions = {
  ...Object.fromEntries([
    "base-ui/accordion", "base-ui/dialog", "base-ui/radio-group", "base-ui/switch",
    "radix-primitives/accordion", "radix-primitives/dialog", "radix-primitives/switch",
  ].map(key => [key, { preview: "scripts/native-preview-smoke.mjs; docs/native-preview-engine.md#verification-coverage-and-handoff" }])),
  "base-ui/tabs": { preview: "scripts/native-preview-smoke.mjs; scripts/export-smoke.mjs; docs/sprint-3-acceptance.md#tabs-extension" },
};
