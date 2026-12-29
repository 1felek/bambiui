"use client";
import * as React from "react";
import { Field } from "../components/bui/field";
import { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput, NumberFieldScrubArea } from "../components/bui/number-field";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const Seats = (props: React.ComponentProps<typeof NumberField>) => (
  <NumberField {...props}>
    <NumberFieldGroup><NumberFieldDecrement>less</NumberFieldDecrement><NumberFieldInput aria-label="Quantity" /><NumberFieldIncrement /></NumberFieldGroup>
  </NumberField>
);

export default function Page() {
  const [seats, change] = useHeld<number | null>(4);
  return (
    <>
      <Case name="Own">
        <NumberField ref={root} className="own" onPointerDown={pressed} defaultValue={4} onValueChange={(seats) => note("own", seats)}>
          <NumberFieldScrubArea>Seats</NumberFieldScrubArea><NumberFieldGroup><NumberFieldInput aria-label="Seats" /></NumberFieldGroup>
        </NumberField>
      </Case>
      <Given><Seats defaultValue={5} /></Given>
      <Case name="Held"><Seats value={seats} onValueChange={change} /></Case>
      <Case name="Default"><Seats defaultValue={4} /></Case>
      <Case name="MinAndMax"><Seats defaultValue={0} min={0} max={5} /></Case>
      <Case name="Plain"><Seats defaultValue={4} /></Case>
      <Case name="Disabled"><Seats disabled defaultValue={4} onValueChange={(seats) => note("Disabled", seats)} /></Case>
      <Case name="ReadOnly"><Seats readOnly defaultValue={4} onValueChange={(seats) => note("ReadOnly", seats)} /></Case>
      <Case name="Invalid"><Field invalid><Seats defaultValue={4} /></Field></Case>
    </>
  );
}
