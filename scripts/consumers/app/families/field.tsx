"use client";
import { Field, FieldControl, FieldDescription, FieldError, FieldItem, FieldLabel } from "../components/bui/field";
import { Radio, RadioGroup, RadioLabel } from "../components/bui/radio-group";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [city, change] = useHeld("Izmir");
  return (
    <>
      <Case name="Own">
        <Field ref={root} className="own" onPointerDown={pressed} validationMode="onBlur" validate={(value) => (String(value).length < 7 ? "Too short." : null)}>
          <FieldLabel>City</FieldLabel><FieldControl defaultValue="Izmir" onValueChange={(text) => note("own", text)} /><FieldDescription>Where you live.</FieldDescription><FieldError />
        </Field>
      </Case>
      <Given><Field><FieldLabel>City</FieldLabel><FieldControl defaultValue="a" /></Field></Given>
      <Case name="Held"><Field><FieldLabel>City</FieldLabel><FieldControl value={city} onValueChange={change} /></Field></Case>
      <Case name="Required"><Field validationMode="onBlur"><FieldLabel>Company</FieldLabel><FieldControl required /><FieldError match="valueMissing">Who pays?</FieldError></Field></Case>
      <Case name="Options">
        <Field><RadioGroup aria-label="Size">{["Small", "Large"].map((size) => <FieldItem key={size}><RadioLabel><Radio value={size} /> {size}</RadioLabel></FieldItem>)}</RadioGroup></Field>
      </Case>
      <Case name="Disabled"><Field disabled><FieldLabel>City</FieldLabel><FieldControl defaultValue="Izmir" onValueChange={(text) => note("Disabled", text)} /></Field></Case>
      <Case name="Invalid"><Field invalid><FieldLabel>City</FieldLabel><FieldControl defaultValue="Izmir" /></Field></Case>
    </>
  );
}
