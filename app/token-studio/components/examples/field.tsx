"use client";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "../field";

export const Default = () => (
  <Field>
    <FieldLabel>Project name</FieldLabel>
    <FieldControl placeholder="Forest house" />
    <FieldDescription>Your team sees this name.</FieldDescription>
  </Field>
);

export const Required = () => (
  <Field validationMode="onBlur">
    <FieldLabel>Company</FieldLabel>
    <FieldControl required />
    <FieldError match="valueMissing">Enter your company.</FieldError>
  </Field>
);

export const Invalid = () => (
  <Field invalid>
    <FieldLabel>Email</FieldLabel>
    <FieldControl defaultValue="deniz@" />
    <FieldError match>Enter the rest of the address.</FieldError>
  </Field>
);

export const Disabled = () => (
  <Field disabled>
    <FieldLabel>Plan</FieldLabel>
    <FieldControl defaultValue="Team" />
  </Field>
);

export const Textarea = () => (
  <Field>
    <FieldLabel>Notes</FieldLabel>
    <FieldControl render={<textarea rows={3} />} placeholder="Anything we should know" />
  </Field>
);
