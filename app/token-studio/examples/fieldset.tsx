"use client";
import { Field } from "@base-ui/react/field";
import { Fieldset } from "@base-ui/react/fieldset";

export function Default() {
  return (
    <Fieldset.Root className="bui-fieldset">
      <Fieldset.Legend className="bui-fieldset-legend">Billing address</Fieldset.Legend>
      <Field.Root className="bui-field">
        <Field.Label className="bui-field-label">Company</Field.Label>
        <Field.Control className="bui-input" />
      </Field.Root>
      <Field.Root className="bui-field">
        <Field.Label className="bui-field-label">Tax ID</Field.Label>
        <Field.Control className="bui-input" />
      </Field.Root>
    </Fieldset.Root>
  );
}

export const Disabled = () => (
  <Fieldset.Root className="bui-fieldset" disabled>
    <Fieldset.Legend className="bui-fieldset-legend">Billing address</Fieldset.Legend>
    <Field.Root className="bui-field">
      <Field.Label className="bui-field-label">Company</Field.Label>
      <Field.Control className="bui-input" defaultValue="Forest Ltd" />
    </Field.Root>
  </Fieldset.Root>
);
