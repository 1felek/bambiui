"use client";
import { Field } from "@base-ui/react/field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

function Plans({ disabledItem, ...props }: RadioGroup.Props<string> & { disabledItem?: string }) {
  return (
    <RadioGroup className="bui-radio-group" defaultValue="monthly" aria-label="Plan" {...props}>
      {["monthly", "yearly"].map((plan) => (
        <label key={plan} className="bui-radio-label">
          <Radio.Root className="bui-radio" value={plan} disabled={plan === disabledItem}>
            <Radio.Indicator className="bui-radio-indicator" />
          </Radio.Root>
          {plan === "monthly" ? "Monthly" : "Yearly"}
        </label>
      ))}
    </RadioGroup>
  );
}

export const Default = () => <Plans />;

export const NothingSelected = () => <Plans defaultValue={undefined} />;

export const Horizontal = () => <Plans data-orientation="horizontal" />;

export const DisabledItem = () => <Plans disabledItem="yearly" />;

export const ReadOnly = () => <Plans readOnly />;

export const Disabled = () => <Plans disabled />;

export const Invalid = () => (
  <Field.Root invalid>
    <Plans defaultValue={undefined} />
  </Field.Root>
);
