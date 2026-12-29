"use client";
import * as React from "react";
import { Field } from "../components/bui/field";
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectPopup, SelectSeparator, SelectTrigger, SelectValue } from "../components/bui/select";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

const cities = { ist: "Istanbul", ank: "Ankara", izm: "Izmir" };
const items = Object.entries(cities).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>);
type CityProps = Omit<React.ComponentProps<typeof Select<string>>, "children" | "items">;
const City = (props: CityProps) => (
  <Select items={cities} defaultValue={props.value === undefined ? "ist" : undefined} {...props}>
    <SelectTrigger aria-label="City"><SelectValue /></SelectTrigger>
    <SelectPopup>{items}</SelectPopup>
  </Select>
);

export default function Page() {
  const [city, change] = useHeld<string | null>("ist");
  return (
    <>
      <Case name="Own">
        <Select items={cities} defaultValue="ist" onValueChange={(city) => note("own", city)}>
          <SelectTrigger aria-label="Office" className="wide"><SelectValue /></SelectTrigger>
          <SelectPopup ref={root} className="own" onPointerDown={pressed} aria-label="Offices">
            <SelectGroup><SelectGroupLabel>Turkey</SelectGroupLabel>{items}</SelectGroup><SelectSeparator /><SelectItem value="ber" disabled>Berlin</SelectItem>
          </SelectPopup>
        </Select>
      </Case>
      <Given><City defaultValue="ank" /></Given>
      <Case name="Held"><City value={city} onValueChange={change} /></Case>
      <Case name="Default"><City /></Case>
      <Case name="Several">
        <Select items={cities} multiple defaultValue={["ist"]} onValueChange={(cities) => note("several", cities)}><SelectTrigger aria-label="Cities"><SelectValue /></SelectTrigger><SelectPopup>{items}</SelectPopup></Select>
      </Case>
      <Case name="Disabled"><City disabled onValueChange={(city) => note("Disabled", city)} /></Case>
      <Case name="ReadOnly"><City readOnly onValueChange={(city) => note("ReadOnly", city)} /></Case>
      <Case name="Invalid"><Field invalid><City /></Field></Case>
      <Placed>
        {(container) => (
          <Select items={cities} defaultValue="ist"><SelectTrigger aria-label="City"><SelectValue /></SelectTrigger><SelectPopup side="right" sideOffset={14} portal={{ container }}>{items}</SelectPopup></Select>
        )}
      </Placed>
    </>
  );
}
