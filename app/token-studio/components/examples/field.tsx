"use client";
import { Field } from "@base-ui/react/field";

export const Default = () => (
  <Field.Root className="bui-field">
    <Field.Label className="bui-field-label">Project name</Field.Label>
    <Field.Control className="bui-input" placeholder="Forest house" />
    <Field.Description className="bui-field-description">Your team sees this name.</Field.Description>
  </Field.Root>
);

export const Required = () => (
  <Field.Root className="bui-field" validationMode="onBlur">
    <Field.Label className="bui-field-label">Company</Field.Label>
    <Field.Control className="bui-input" required />
    <Field.Error className="bui-field-error" match="valueMissing">Enter your company.</Field.Error>
  </Field.Root>
);

export const Invalid = () => (
  <Field.Root className="bui-field" invalid>
    <Field.Label className="bui-field-label">Email</Field.Label>
    <Field.Control className="bui-input" defaultValue="deniz@" />
    <Field.Error className="bui-field-error" match>Enter the rest of the address.</Field.Error>
  </Field.Root>
);

export const Disabled = () => (
  <Field.Root className="bui-field" disabled>
    <Field.Label className="bui-field-label">Plan</Field.Label>
    <Field.Control className="bui-input" defaultValue="Team" />
  </Field.Root>
);

export const Textarea = () => (
  <Field.Root className="bui-field">
    <Field.Label className="bui-field-label">Notes</Field.Label>
    <Field.Control className="bui-input" render={<textarea rows={3} />} placeholder="Anything we should know" />
  </Field.Root>
);
