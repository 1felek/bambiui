"use client";
import { Checkbox, CheckboxLabel } from "../components/bui/checkbox";
import { CheckboxGroup, CheckboxGroupItem, type CheckboxGroupProps } from "../components/bui/checkbox-group";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const weekend = <><CheckboxLabel><Checkbox value="sat" /> Saturday</CheckboxLabel><CheckboxLabel><Checkbox value="sun" /> Sunday</CheckboxLabel></>;
const Days = (props: CheckboxGroupProps) => <CheckboxGroup aria-label="Days" {...props}>{weekend}</CheckboxGroup>;
const rights = ["read", "write"];

export default function Page() {
  const [days, change] = useHeld(["sat"]);
  return (
    <>
      <Case name="Own"><CheckboxGroup ref={root} className="own" onPointerDown={pressed} aria-label="Days" defaultValue={["sat"]} onValueChange={(days) => note("own", days)}>{weekend}</CheckboxGroup></Case>
      <Given><Days defaultValue={["sat", "sun"]} /></Given>
      <Case name="Held"><Days value={days} onValueChange={change} /></Case>
      <Case name="Default">
        <CheckboxGroup defaultValue={["read"]} allValues={rights} aria-label="Rights">
          <CheckboxLabel><Checkbox parent /> All permissions</CheckboxLabel>
          {rights.map((right) => <CheckboxGroupItem key={right}><Checkbox value={right} /> {right}</CheckboxGroupItem>)}
        </CheckboxGroup>
      </Case>
      <Case name="Disabled"><Days disabled defaultValue={["sat"]} onValueChange={(days) => note("Disabled", days)} /></Case>
    </>
  );
}
