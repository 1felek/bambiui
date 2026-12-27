"use client";
import { Field, FieldDescription, FieldError, FieldLabel } from "../field";
import { NativeSelect, type NativeSelectProps } from "../native-select";

const Status = (props: NativeSelectProps) => (
  <NativeSelect aria-label="Status" {...props}>
    <option>Open</option>
    <option>In review</option>
    <option>Closed</option>
  </NativeSelect>
);

// The browser draws the list, so phones show their own picker. For a list you can style, use Select.
export const Default = () => <Status />;

export const Small = () => <Status size="small" />;

export const Placeholder = () => (
  <NativeSelect defaultValue="" required aria-label="Country">
    <option value="" disabled>Choose a country</option>
    <option>Finland</option>
    <option>Portugal</option>
    <option>Turkey</option>
  </NativeSelect>
);

export const Grouped = () => (
  <NativeSelect defaultValue="Oak" aria-label="Material">
    <optgroup label="Wood">
      <option>Oak</option>
      <option>Pine</option>
    </optgroup>
    <optgroup label="Stone">
      <option>Granite</option>
      <option disabled>Marble (sold out)</option>
    </optgroup>
  </NativeSelect>
);

export const Multiple = () => (
  <NativeSelect multiple htmlSize={4} defaultValue={["Design", "Hiring"]} aria-label="Topics">
    <option>Design</option>
    <option>Research</option>
    <option>Hiring</option>
    <option>Finance</option>
  </NativeSelect>
);

export const Disabled = () => <Status disabled />;

export const WithLabel = () => (
  <Field>
    <FieldLabel>Time zone</FieldLabel>
    <NativeSelect defaultValue="Istanbul">
      <option>Helsinki</option>
      <option>Istanbul</option>
      <option>Lisbon</option>
    </NativeSelect>
    <FieldDescription>Reminders follow this clock.</FieldDescription>
  </Field>
);

export const Invalid = () => (
  <Field invalid>
    <FieldLabel>Plan</FieldLabel>
    <NativeSelect defaultValue="Free">
      <option>Free</option>
      <option>Team</option>
    </NativeSelect>
    <FieldError match>Four people need the Team plan.</FieldError>
  </Field>
);
