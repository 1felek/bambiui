"use client";
import { Field } from "@base-ui/react/field";
import { OTPField } from "@base-ui/react/otp-field";

// The label names the first box; the others need a name of their own.
function Code({ length = 6, invalid, ...props }: Partial<OTPField.Root.Props> & { invalid?: boolean }) {
  return (
    <Field.Root className="bui-field" invalid={invalid}>
      <Field.Label className="bui-field-label">Verification code</Field.Label>
      <OTPField.Root className="bui-otp-field" length={length} {...props}>
        {Array.from({ length }, (_, index) => (
          <OTPField.Input key={index} className="bui-otp-field-input" aria-label={index ? `Character ${index + 1} of ${length}` : undefined} />
        ))}
      </OTPField.Root>
    </Field.Root>
  );
}

export const Default = () => <Code defaultValue="482" />;

export const FourDigits = () => <Code length={4} />;

export const Grouped = () => (
  <Field.Root className="bui-field">
    <Field.Label className="bui-field-label">Verification code</Field.Label>
    <OTPField.Root className="bui-otp-field" length={6} defaultValue="123456">
      {[0, 1, 2].map((index) => <OTPField.Input key={index} className="bui-otp-field-input" aria-label={index ? `Digit ${index + 1}` : undefined} />)}
      <OTPField.Separator className="bui-otp-field-separator" />
      {[3, 4, 5].map((index) => <OTPField.Input key={index} className="bui-otp-field-input" aria-label={`Digit ${index + 1}`} />)}
    </OTPField.Root>
  </Field.Root>
);

export const Alphanumeric = () => <Code validationType="alphanumeric" defaultValue="A7K" />;

export const Masked = () => <Code mask defaultValue="4821" />;

export const ReadOnly = () => <Code readOnly defaultValue="482913" />;

export const Disabled = () => <Code disabled defaultValue="48" />;

export const Invalid = () => <Code invalid defaultValue="000000" />;
