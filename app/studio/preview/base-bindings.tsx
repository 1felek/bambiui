import { Accordion } from "@base-ui/react/accordion";
import { Dialog } from "@base-ui/react/dialog";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Switch } from "@base-ui/react/switch";
import { Tabs } from "@base-ui/react/tabs";
import { nativeBinding, type NativeBindingProps } from "./binding";
import { baseDeliveries, tabsContent } from "./base-delivery";

function SwitchSpecimen({ part, structure, configuration }: NativeBindingProps<"root" | "thumb">) {
  return <form aria-label="Switch form" {...structure("switches")}>
    <div {...structure("row")}>
      <Switch.Root {...part("root", structure("track").className)} aria-label="Notifications" name={String(configuration.get("root.name") ?? "notifications")} value="enabled"
              disabled={configuration.get("root.disabled") === true} readOnly={configuration.get("root.readOnly") === true}>
        <Switch.Thumb {...part("thumb", structure("thumb").className)} />
      </Switch.Root>
      <span aria-hidden="true">Notifications</span>
    </div>
    <div {...structure("row")}>
      <Switch.Root {...part("root", structure("track").className)} aria-label="Unavailable notifications" disabled>
        <Switch.Thumb {...part("thumb", structure("thumb").className)} />
      </Switch.Root>
      <span aria-hidden="true">Unavailable notifications</span>
    </div>
  </form>;
}

function AccordionSpecimen({ part, structure, configuration }: NativeBindingProps<"root" | "item" | "header" | "trigger" | "panel">) {
  return <Accordion.Root {...part("root", structure("accordion").className)} multiple={configuration.get("root.multiple") === true} disabled={configuration.get("root.disabled") === true}>
    {[["shipping", "Shipping", "Ships in two business days."], ["returns", "Returns", "Returns are accepted for 30 days."], ["archived", "Archived", "This section is unavailable."]].map(([value, label, message]) =>
      <Accordion.Item key={value} value={value} disabled={value === "archived"} {...part("item")}>
        <Accordion.Header {...part("header")}>
          <Accordion.Trigger {...part("trigger", structure("trigger").className)}>{label}</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel {...part("panel")} keepMounted>{message}</Accordion.Panel>
      </Accordion.Item>)}
  </Accordion.Root>;
}

function DialogSpecimen({ part, structure, portal, configuration }: NativeBindingProps<"trigger" | "backdrop" | "popup" | "title" | "description" | "close">) {
  return <Dialog.Root disablePointerDismissal={configuration.get("root.disablePointerDismissal") === true}>
    <Dialog.Trigger {...part("trigger", structure("trigger").className)}>Open settings</Dialog.Trigger>
    {portal && <Dialog.Portal container={portal}>
      <Dialog.Backdrop {...part("backdrop", structure("backdrop").className)} />
      <Dialog.Viewport {...structure("viewport")}>
        <Dialog.Popup {...part("popup", structure("popup").className)}>
          <Dialog.Title {...part("title")}>Notification settings</Dialog.Title>
          <Dialog.Description {...part("description")}>Edit the note for this specimen.</Dialog.Description>
          <input {...structure("note")} aria-label="Dialog note" />
          <Dialog.Close {...part("close", structure("trigger").className)}>Close settings</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>}
  </Dialog.Root>;
}

function RadioGroupSpecimen({ part, structure, configuration }: NativeBindingProps<"group" | "item" | "indicator">) {
  return <form aria-label="Radio group form">
    <RadioGroup {...part("group", structure("radioGroup").className)} aria-label="Delivery speed" name="speed" defaultValue="standard"
          disabled={configuration.get("group.disabled") === true} readOnly={configuration.get("group.readOnly") === true}>
      {[["standard", "Standard"], ["express", "Express"], ["unavailable", "Unavailable delivery"]].map(([value, label]) =>
        <label key={value} {...structure("row")}>
          <Radio.Root {...part("item", structure("radio").className)} value={value} disabled={value === "unavailable"} aria-label={label}>
            <Radio.Indicator {...part("indicator")} />
          </Radio.Root>
          <span aria-hidden="true">{label}</span>
        </label>)}
    </RadioGroup>
  </form>;
}

function TabsSpecimen({ part, structure, configuration }: NativeBindingProps<"root" | "list" | "tab" | "panel">) {
  return <Tabs.Root {...part("root", structure("tabs").className)} defaultValue="overview"
    orientation={configuration.get("root.orientation") === "vertical" ? "vertical" : "horizontal"}>
    <Tabs.List {...part("list", structure("tabList").className)} aria-label="Project views" activateOnFocus={configuration.get("list.activateOnFocus") === true}>
      {tabsContent.map(([value, label]) => <Tabs.Tab key={value} {...part("tab", structure("tab").className)} value={value} disabled={value === "archive"}>{label}</Tabs.Tab>)}
    </Tabs.List>
    {tabsContent.map(([value, , description]) => <Tabs.Panel key={value} {...part("panel")} value={value}>{description}</Tabs.Panel>)}
  </Tabs.Root>;
}

export const baseBindings = [
  nativeBinding("base-ui", "base-tabs", ["root", "list", "tab", "panel"], false, TabsSpecimen, ["root.orientation", "list.activateOnFocus"], baseDeliveries["base-tabs"]),
  nativeBinding("base-ui", "base-switch", ["root", "thumb"], false, SwitchSpecimen, ["root.disabled", "root.readOnly", "root.name"], baseDeliveries["base-switch"]),
  nativeBinding("base-ui", "base-accordion", ["root", "item", "header", "trigger", "panel"], false, AccordionSpecimen, ["root.multiple", "root.disabled"], baseDeliveries["base-accordion"]),
  nativeBinding("base-ui", "base-dialog", ["trigger", "backdrop", "popup", "title", "description", "close"], true, DialogSpecimen, ["root.disablePointerDismissal"], baseDeliveries["base-dialog"]),
  nativeBinding("base-ui", "base-radio-group", ["group", "item", "indicator"], false, RadioGroupSpecimen, ["group.disabled", "group.readOnly"], baseDeliveries["base-radio-group"]),
];
