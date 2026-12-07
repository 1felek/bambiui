import type { NativeDelivery } from "./binding.ts";
import { baseStructure, baseStructureAttributes, emitBaseStructure, type BaseStructure } from "./base-structure.ts";

function delivery(keys: readonly BaseStructure[], body: string): NativeDelivery {
  return Object.freeze({
    body,
    structuralTargets: keys,
    ...(keys.includes("portal") ? { portalTarget: "portal" } : {}),
    structuralCss: (scope: string) => emitBaseStructure(keys, scope),
    structuralAttributes: (key: string, scope: string) => {
      const target = keys.find(item => item === key);
      if (!target) throw new Error(`Structural target not declared by the binding: ${key}`);
      return baseStructureAttributes(target, scope);
    },
  });
}

export const tabsContent = [
  ["overview", "Overview", "Review the project summary."],
  ["activity", "Activity", "See recent project changes."],
  ["archive", "Archive", "Archived records are unavailable."],
] as const;

// Trusted source templates, reviewed against the pinned native compositions. No authored text is interpolated here.
export const baseDeliveries = Object.freeze({
  "base-tabs": delivery(baseStructure.tabs, `<Tabs.Root {...part("root", "tabs")} defaultValue="overview">
  <Tabs.List {...part("list", "tabList")} aria-label="Project views">
    {${JSON.stringify(tabsContent)}.map(([value, label]) =>
      <Tabs.Tab key={value} {...part("tab", "tab")} value={value} disabled={value === "archive"}>{label}</Tabs.Tab>)}
  </Tabs.List>
  {${JSON.stringify(tabsContent)}.map(([value, , description]) =>
    <Tabs.Panel key={value} {...part("panel")} value={value}>{description}</Tabs.Panel>)}
</Tabs.Root>`),
  "base-switch": delivery(baseStructure.switch, `<form aria-label="Switch form" {...structure("switches")}>
  <div {...structure("row")}>
    <Switch.Root {...part("root", "track")} aria-label="Notifications" name="notifications" value="enabled">
      <Switch.Thumb {...part("thumb", "thumb")} />
    </Switch.Root>
    <span aria-hidden="true">Notifications</span>
  </div>
  <div {...structure("row")}>
    <Switch.Root {...part("root", "track")} aria-label="Unavailable notifications" disabled>
      <Switch.Thumb {...part("thumb", "thumb")} />
    </Switch.Root>
    <span aria-hidden="true">Unavailable notifications</span>
  </div>
</form>`),
  "base-accordion": delivery(baseStructure.accordion, `<Accordion.Root {...part("root", "accordion")}>
  {[["shipping", "Shipping", "Ships in two business days."], ["returns", "Returns", "Returns are accepted for 30 days."], ["archived", "Archived", "This section is unavailable."]].map(([value, label, message]) =>
    <Accordion.Item key={value} value={value} disabled={value === "archived"} {...part("item")}>
      <Accordion.Header {...part("header")}>
        <Accordion.Trigger {...part("trigger", "trigger")}>{label}</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel {...part("panel")} keepMounted>{message}</Accordion.Panel>
    </Accordion.Item>)}
</Accordion.Root>`),
  "base-dialog": delivery(baseStructure.dialog, `<Dialog.Root>
  <Dialog.Trigger {...part("trigger", "trigger")}>Open settings</Dialog.Trigger>
  {portal && <Dialog.Portal container={portal}>
    <Dialog.Backdrop {...part("backdrop", "backdrop")} />
    <Dialog.Viewport {...structure("viewport")}>
      <Dialog.Popup {...part("popup", "popup")}>
        <Dialog.Title {...part("title")}>Notification settings</Dialog.Title>
        <Dialog.Description {...part("description")}>Edit the note for this specimen.</Dialog.Description>
        <input {...structure("note")} aria-label="Dialog note" />
        <Dialog.Close {...part("close", "trigger")}>Close settings</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Viewport>
  </Dialog.Portal>}
</Dialog.Root>`),
  "base-radio-group": delivery(baseStructure.radio, `<form aria-label="Radio group form">
  <RadioGroup {...part("group", "radioGroup")} aria-label="Delivery speed" name="speed" defaultValue="standard">
    {[["standard", "Standard"], ["express", "Express"], ["unavailable", "Unavailable delivery"]].map(([value, label]) =>
      <label key={value} {...structure("row")}>
        <Radio.Root {...part("item", "radio")} value={value} disabled={value === "unavailable"} aria-label={label}>
          <Radio.Indicator {...part("indicator")} />
        </Radio.Root>
        <span aria-hidden="true">{label}</span>
      </label>)}
  </RadioGroup>
</form>`),
});
