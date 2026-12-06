import { Accordion } from "@base-ui/react/accordion";
import { Dialog } from "@base-ui/react/dialog";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Switch } from "@base-ui/react/switch";
import { nativeBinding, type NativeBindingProps } from "./binding";
import styles from "./structure.module.css";

function SwitchSpecimen({ part }: NativeBindingProps<"root" | "thumb">) {
  return <form aria-label="Switch form" className={styles.switches}>
    <div className={styles.row}>
      <Switch.Root {...part("root", styles.track)} aria-label="Notifications" name="notifications" value="enabled">
        <Switch.Thumb {...part("thumb", styles.thumb)} />
      </Switch.Root>
      <span aria-hidden="true">Notifications</span>
    </div>
    <div className={styles.row}>
      <Switch.Root {...part("root", styles.track)} aria-label="Unavailable notifications" disabled>
        <Switch.Thumb {...part("thumb", styles.thumb)} />
      </Switch.Root>
      <span aria-hidden="true">Unavailable notifications</span>
    </div>
  </form>;
}

function AccordionSpecimen({ part }: NativeBindingProps<"root" | "item" | "header" | "trigger" | "panel">) {
  return <Accordion.Root {...part("root", styles.accordion)}>
    {[["shipping", "Shipping", "Ships in two business days."], ["returns", "Returns", "Returns are accepted for 30 days."], ["archived", "Archived", "This section is unavailable."]].map(([value, label, message]) =>
      <Accordion.Item key={value} value={value} disabled={value === "archived"} {...part("item")}>
        <Accordion.Header {...part("header")}>
          <Accordion.Trigger {...part("trigger", styles.trigger)}>{label}</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel {...part("panel")} keepMounted>{message}</Accordion.Panel>
      </Accordion.Item>)}
  </Accordion.Root>;
}

function DialogSpecimen({ part, portal }: NativeBindingProps<"trigger" | "backdrop" | "popup" | "title" | "description" | "close">) {
  return <Dialog.Root>
    <Dialog.Trigger {...part("trigger", styles.trigger)}>Open settings</Dialog.Trigger>
    {portal && <Dialog.Portal container={portal}>
      <Dialog.Backdrop {...part("backdrop", styles.backdrop)} />
      <Dialog.Viewport className={styles.viewport}>
        <Dialog.Popup {...part("popup", `${styles.popup} ${styles.basePopup}`)}>
          <Dialog.Title {...part("title")}>Notification settings</Dialog.Title>
          <Dialog.Description {...part("description")}>Edit the note for this specimen.</Dialog.Description>
          <input className={styles.note} aria-label="Dialog note" />
          <Dialog.Close {...part("close", styles.trigger)}>Close settings</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>}
  </Dialog.Root>;
}

function RadioGroupSpecimen({ part }: NativeBindingProps<"group" | "item" | "indicator">) {
  return <form aria-label="Radio group form">
    <RadioGroup {...part("group", styles.radioGroup)} aria-label="Delivery speed" name="speed" defaultValue="standard">
      {[["standard", "Standard"], ["express", "Express"], ["unavailable", "Unavailable delivery"]].map(([value, label]) =>
        <label key={value} className={styles.row}>
          <Radio.Root {...part("item", styles.radio)} value={value} disabled={value === "unavailable"} aria-label={label}>
            <Radio.Indicator {...part("indicator")} />
          </Radio.Root>
          <span aria-hidden="true">{label}</span>
        </label>)}
    </RadioGroup>
  </form>;
}

export const baseBindings = [
  nativeBinding("base-ui", "base-switch", ["root", "thumb"], false, SwitchSpecimen),
  nativeBinding("base-ui", "base-accordion", ["root", "item", "header", "trigger", "panel"], false, AccordionSpecimen),
  nativeBinding("base-ui", "base-dialog", ["trigger", "backdrop", "popup", "title", "description", "close"], true, DialogSpecimen),
  nativeBinding("base-ui", "base-radio-group", ["group", "item", "indicator"], false, RadioGroupSpecimen),
];
