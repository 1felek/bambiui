"use client";
import { Checkbox } from "@base-ui/react/checkbox";
import { Field } from "@base-ui/react/field";

function Option({ label = "Weekly digest", ...props }: Checkbox.Root.Props & { label?: string }) {
  return (
    <label className="bui-checkbox-label">
      <Checkbox.Root className="bui-checkbox" {...props}>
        <Checkbox.Indicator className="bui-checkbox-indicator">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
            <path d={props.indeterminate ? "M4 8h8" : "m3.5 8.5 3 3 6-7"} />
          </svg>
        </Checkbox.Indicator>
      </Checkbox.Root>
      {label}
    </label>
  );
}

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
