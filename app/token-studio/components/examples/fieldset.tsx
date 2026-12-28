"use client";
import { Field, FieldControl, FieldLabel } from "../field";
import { Fieldset, FieldsetLegend } from "../fieldset";

export function Default() {
  return (
    <Fieldset>
      <FieldsetLegend>Billing address</FieldsetLegend>
      <Field>
        <FieldLabel>Company</FieldLabel>
        <FieldControl />
      </Field>
      <Field>
        <FieldLabel>Tax ID</FieldLabel>
        <FieldControl />
      </Field>
    </Fieldset>
  );
}

export const Disabled = () => (
  <Fieldset disabled>
    <FieldsetLegend>Billing address</FieldsetLegend>
    <Field>
      <FieldLabel>Company</FieldLabel>
      <FieldControl defaultValue="Forest Ltd" />
    </Field>
  </Fieldset>
);
