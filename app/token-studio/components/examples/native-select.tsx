"use client";
import type { ComponentProps } from "react";
import { Field } from "@base-ui/react/field";

const Chevron = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="m4 6 4 4 4-4" />
  </svg>
);

function Status({ size, ...props }: Omit<ComponentProps<"select">, "size"> & { size?: "small" }) {
  return (
    <span className="bui-native-select" data-size={size}>
      <select className="bui-input" aria-label="Status" {...props}>
        <option>Open</option>
        <option>In review</option>
        <option>Closed</option>
      </select>
      <Chevron />
    </span>
  );
}

// The browser draws the list, so phones show their own picker. For a list you can style, use Select.
export const Default = () => <Status />;

export const Small = () => <Status size="small" />;

export const Placeholder = () => (
  <span className="bui-native-select">
    <select className="bui-input" defaultValue="" required aria-label="Country">
      <option value="" disabled>Choose a country</option>
      <option>Finland</option>
      <option>Portugal</option>
      <option>Turkey</option>
    </select>
    <Chevron />
  </span>
);

export const Grouped = () => (
  <span className="bui-native-select">
    <select className="bui-input" defaultValue="Oak" aria-label="Material">
      <optgroup label="Wood">
        <option>Oak</option>
        <option>Pine</option>
      </optgroup>
      <optgroup label="Stone">
        <option>Granite</option>
        <option disabled>Marble (sold out)</option>
      </optgroup>
    </select>
    <Chevron />
  </span>
);

export const Multiple = () => (
  <span className="bui-native-select">
    <select className="bui-input" multiple size={4} defaultValue={["Design", "Hiring"]} aria-label="Topics">
      <option>Design</option>
      <option>Research</option>
      <option>Hiring</option>
      <option>Finance</option>
    </select>
  </span>
);

export const Disabled = () => <Status disabled />;

export const WithLabel = () => (
  <Field.Root className="bui-field">
    <Field.Label className="bui-field-label">Time zone</Field.Label>
    <span className="bui-native-select">
      <Field.Control className="bui-input" defaultValue="Istanbul" render={<select><option>Helsinki</option><option>Istanbul</option><option>Lisbon</option></select>} />
      <Chevron />
    </span>
    <Field.Description className="bui-field-description">Reminders follow this clock.</Field.Description>
  </Field.Root>
);

export const Invalid = () => (
  <Field.Root className="bui-field" invalid>
    <Field.Label className="bui-field-label">Plan</Field.Label>
    <span className="bui-native-select">
      <Field.Control className="bui-input" defaultValue="Free" render={<select><option>Free</option><option>Team</option></select>} />
      <Chevron />
    </span>
    <Field.Error className="bui-field-error" match>Four people need the Team plan.</Field.Error>
  </Field.Root>
);
