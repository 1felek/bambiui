"use client";
import { Field, FieldLabel } from "../field";
import { OTPField, OTPFieldInput, OTPFieldSeparator, type OTPFieldProps } from "../otp-field";

// The label names the first box; the others need a name of their own.
function Code({ length = 6, invalid, ...props }: Partial<OTPFieldProps> & { invalid?: boolean }) {
  return (
    <Field invalid={invalid}>
      <FieldLabel>Verification code</FieldLabel>
      <OTPField length={length} {...props}>
        {Array.from({ length }, (_, index) => (
          <OTPFieldInput key={index} aria-label={index ? `Character ${index + 1} of ${length}` : undefined} />
        ))}
      </OTPField>
    </Field>
  );
}

export const Default = () => <Code defaultValue="482" />;

export const FourDigits = () => <Code length={4} />;

export const Grouped = () => (
  <Field>
    <FieldLabel>Verification code</FieldLabel>
    <OTPField length={6} defaultValue="123456">
      {[0, 1, 2].map((index) => <OTPFieldInput key={index} aria-label={index ? `Digit ${index + 1}` : undefined} />)}
      <OTPFieldSeparator />
      {[3, 4, 5].map((index) => <OTPFieldInput key={index} aria-label={`Digit ${index + 1}`} />)}
    </OTPField>
  </Field>
);

export const Alphanumeric = () => <Code validationType="alphanumeric" defaultValue="A7K" />;

export const Masked = () => <Code mask defaultValue="4821" />;

export const ReadOnly = () => <Code readOnly defaultValue="482913" />;

export const Disabled = () => <Code disabled defaultValue="48" />;

export const Invalid = () => <Code invalid defaultValue="000000" />;
