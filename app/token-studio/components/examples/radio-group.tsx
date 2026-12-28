"use client";
import { Field } from "@base-ui/react/field";
import { Radio, RadioGroup, RadioLabel, type RadioGroupProps } from "../radio-group";

// In a field each option needs a Field.Item, or all of them get the id and the name of the first.
function Plans({ disabledItem, invalid = false, ...props }: RadioGroupProps<string> & { disabledItem?: string; invalid?: boolean }) {
  return (
    <Field.Root invalid={invalid}>
      <RadioGroup defaultValue="monthly" aria-label="Plan" {...props}>
        {["monthly", "yearly"].map((plan) => (
          <Field.Item key={plan}>
            <Field.Label render={<RadioLabel />}>
              <Radio value={plan} disabled={plan === disabledItem} />
              {plan === "monthly" ? "Monthly" : "Yearly"}
            </Field.Label>
          </Field.Item>
        ))}
      </RadioGroup>
    </Field.Root>
  );
}

export const Default = () => <Plans />;

export const NothingSelected = () => <Plans defaultValue={undefined} />;

export const Horizontal = () => <Plans orientation="horizontal" />;

export const DisabledItem = () => <Plans disabledItem="yearly" />;

export const ReadOnly = () => <Plans readOnly />;

export const Disabled = () => <Plans disabled />;

export const Invalid = () => <Plans invalid defaultValue={undefined} />;
