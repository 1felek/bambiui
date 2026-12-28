"use client";
import { Field } from "@base-ui/react/field";
import { Switch, SwitchLabel, type SwitchProps } from "../switch";

function Setting(props: SwitchProps) {
  return (
    <SwitchLabel>
      <Switch {...props} />
      Notifications
    </SwitchLabel>
  );
}

export const Default = () => <Setting defaultChecked />;

export const Off = () => <Setting />;

export const ReadOnly = () => <Setting readOnly defaultChecked />;

export const Disabled = () => <Setting disabled />;

export const DisabledOn = () => <Setting disabled defaultChecked />;

export const Invalid = () => (
  <Field.Root invalid>
    <Setting />
  </Field.Root>
);
