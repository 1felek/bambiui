"use client";
import { Checkbox, CheckboxLabel } from "../components/bui/checkbox";
import { Field } from "../components/bui/field";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [on, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><CheckboxLabel><Checkbox ref={root} className="own" onPointerDown={pressed} name="terms" onCheckedChange={(on) => note("own", on)} /> I agree to <i>the terms</i></CheckboxLabel></Case>
      <Given><Checkbox aria-label="News" defaultChecked /></Given>
      <Case name="Held"><Checkbox aria-label="News" checked={on} onCheckedChange={change} /></Case>
      <Case name="Unchecked"><CheckboxLabel>Send a copy <Checkbox indicator="✓" /></CheckboxLabel></Case>
      <Case name="ReadOnly"><Checkbox aria-label="Signed" readOnly defaultChecked onCheckedChange={(on) => note("ReadOnly", on)} /></Case>
      <Case name="Checked"><Checkbox aria-label="Signed" defaultChecked /></Case>
      <Case name="Disabled"><Checkbox aria-label="News" disabled onCheckedChange={(on) => note("Disabled", on)} /></Case>
      <Case name="Invalid"><Field invalid><Checkbox aria-label="News" /></Field></Case>
    </>
  );
}
