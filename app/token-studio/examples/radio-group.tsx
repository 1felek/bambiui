"use client";
import { Field } from "@base-ui/react/field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

// In a field each option needs a Field.Item, or all of them get the id and the name of the first.
function Plans({ disabledItem, invalid = false, ...props }: RadioGroup.Props<string> & { disabledItem?: string; invalid?: boolean }) {
  return (
    <Field.Root invalid={invalid}>
      <RadioGroup className="bui-radio-group" defaultValue="monthly" aria-label="Plan" {...props}>
        {["monthly", "yearly"].map((plan) => (
          <Field.Item key={plan}>
            <Field.Label className="bui-radio-label">
              <Radio.Root className="bui-radio" value={plan} disabled={plan === disabledItem}>
                <Radio.Indicator className="bui-radio-indicator" />
              </Radio.Root>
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

export const Horizontal = () => <Plans data-orientation="horizontal" />;

export const DisabledItem = () => <Plans disabledItem="yearly" />;

export const ReadOnly = () => <Plans readOnly />;

export const Disabled = () => <Plans disabled />;

export const Invalid = () => <Plans invalid defaultValue={undefined} />;
