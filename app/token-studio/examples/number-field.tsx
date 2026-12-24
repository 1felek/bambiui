"use client";
import { Field } from "@base-ui/react/field";
import { NumberField } from "@base-ui/react/number-field";

function Quantity(props: NumberField.Root.Props) {
  return (
    <NumberField.Root defaultValue={4} {...props}>
      <NumberField.Group className="bui-number-field-group">
        <NumberField.Decrement className="bui-number-field-button">−</NumberField.Decrement>
        <NumberField.Input className="bui-number-field-input" aria-label="Quantity" />
        <NumberField.Increment className="bui-number-field-button">+</NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}

export const Default = () => <Quantity />;

export const MinAndMax = () => <Quantity defaultValue={0} min={0} max={5} />;

export const Decimals = () => <Quantity defaultValue={1.5} step={0.5} />;

export const Percent = () => <Quantity defaultValue={0.25} step={0.05} format={{ style: "percent" }} />;

export const Currency = () => <Quantity defaultValue={40} format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }} />;

export const ScrubArea = () => (
  <NumberField.Root defaultValue={100}>
    <NumberField.ScrubArea className="bui-number-field-scrub">
      Drag to change width
      <NumberField.ScrubAreaCursor>↔</NumberField.ScrubAreaCursor>
    </NumberField.ScrubArea>
    <NumberField.Group className="bui-number-field-group">
      <NumberField.Input className="bui-number-field-input" aria-label="Width" />
    </NumberField.Group>
  </NumberField.Root>
);

export const ReadOnly = () => <Quantity readOnly />;

export const Disabled = () => <Quantity disabled />;

export const Invalid = () => (
  <Field.Root invalid>
    <Quantity />
  </Field.Root>
);
