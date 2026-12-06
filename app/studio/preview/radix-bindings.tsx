import { Accordion, Dialog, Switch } from "radix-ui";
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

function AccordionSpecimen({ part }: NativeBindingProps<"root" | "item" | "header" | "trigger" | "content">) {
  return <Accordion.Root type="single" collapsible {...part("root", styles.accordion)}>
    {[["shipping", "Shipping", "Ships in two business days."], ["returns", "Returns", "Returns are accepted for 30 days."], ["archived", "Archived", "This section is unavailable."]].map(([value, label, message]) =>
      <Accordion.Item key={value} value={value} disabled={value === "archived"} {...part("item")}>
        <Accordion.Header {...part("header")}>
          <Accordion.Trigger {...part("trigger", styles.trigger)}>{label}</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content {...part("content")}>{message}</Accordion.Content>
      </Accordion.Item>)}
  </Accordion.Root>;
}

function DialogSpecimen({ part, portal }: NativeBindingProps<"trigger" | "overlay" | "content" | "title" | "description" | "close">) {
  return <Dialog.Root>
    <Dialog.Trigger {...part("trigger", styles.trigger)}>Open settings</Dialog.Trigger>
    {portal && <Dialog.Portal container={portal}>
      <Dialog.Overlay {...part("overlay", styles.backdrop)} />
      <Dialog.Content {...part("content", `${styles.popup} ${styles.radixContent}`)}>
        <Dialog.Title {...part("title")}>Notification settings</Dialog.Title>
        <Dialog.Description {...part("description")}>Edit the note for this specimen.</Dialog.Description>
        <input className={styles.note} aria-label="Dialog note" />
        <Dialog.Close {...part("close", styles.trigger)}>Close settings</Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>}
  </Dialog.Root>;
}

export const radixBindings = [
  nativeBinding("radix-primitives", "radix-switch", ["root", "thumb"], false, SwitchSpecimen),
  nativeBinding("radix-primitives", "radix-accordion", ["root", "item", "header", "trigger", "content"], false, AccordionSpecimen),
  nativeBinding("radix-primitives", "radix-dialog", ["trigger", "overlay", "content", "title", "description", "close"], true, DialogSpecimen),
];
