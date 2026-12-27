"use client";
import { Field } from "@base-ui/react/field";
import { Checkbox, CheckboxLabel, type CheckboxProps } from "../checkbox";

const Option = ({ label = "Weekly digest", ...props }: CheckboxProps & { label?: string }) => (
  <CheckboxLabel>
    <Checkbox {...props} />
    {label}
  </CheckboxLabel>
);

export const Default = () => <Option defaultChecked />;

export const Unchecked = () => <Option />;

export const Indeterminate = () => <Option indeterminate label="Some projects" />;

export const ReadOnly = () => <Option readOnly defaultChecked />;

export const Disabled = () => <Option disabled />;

export const DisabledChecked = () => <Option disabled defaultChecked />;

export const Invalid = () => (
  <Field.Root invalid>
    <Option label="Accept the rules" />
  </Field.Root>
);
