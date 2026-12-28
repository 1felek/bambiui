"use client";
import type { ComponentProps } from "react";
import { Field } from "@base-ui/react/field";
import { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput, NumberFieldScrubArea } from "../number-field";

function Quantity(props: ComponentProps<typeof NumberField>) {
  return (
    <NumberField defaultValue={4} {...props}>
      <NumberFieldGroup>
        <NumberFieldDecrement />
        <NumberFieldInput aria-label="Quantity" />
        <NumberFieldIncrement />
      </NumberFieldGroup>
    </NumberField>
  );
}

export const Default = () => <Quantity />;

export const MinAndMax = () => <Quantity defaultValue={0} min={0} max={5} />;

export const Decimals = () => <Quantity defaultValue={1.5} step={0.5} />;

export const Percent = () => <Quantity defaultValue={0.25} step={0.05} format={{ style: "percent" }} />;

export const Currency = () => <Quantity defaultValue={40} format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }} />;

export const ScrubArea = () => (
  <NumberField defaultValue={100}>
    <NumberFieldScrubArea>Drag to change width</NumberFieldScrubArea>
    <NumberFieldGroup>
      <NumberFieldInput aria-label="Width" />
    </NumberFieldGroup>
  </NumberField>
);

export const ReadOnly = () => <Quantity readOnly />;

export const Disabled = () => <Quantity disabled />;

export const Invalid = () => (
  <Field.Root invalid>
    <Quantity />
  </Field.Root>
);
