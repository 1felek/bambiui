"use client";
import { Field } from "@base-ui/react/field";
import { Switch } from "@base-ui/react/switch";

function Setting(props: Switch.Root.Props) {
  return (
    <label className="bui-switch-label">
      <Switch.Root className="bui-switch" {...props}>
        <Switch.Thumb className="bui-switch-thumb" />
      </Switch.Root>
      Notifications
    </label>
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
