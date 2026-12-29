"use client";
import { Field, FieldItem } from "../components/bui/field";
import { Radio, RadioGroup, RadioLabel, type RadioGroupProps } from "../components/bui/radio-group";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const plans = <><RadioLabel><Radio value="monthly" /> Monthly</RadioLabel><RadioLabel><Radio value="yearly" /> Yearly</RadioLabel></>;
const Plans = (props: RadioGroupProps<string>) => <RadioGroup aria-label="Paid" {...props}>{plans}</RadioGroup>;

export default function Page() {
  const [plan, change] = useHeld("monthly");
  return (
    <>
      <Case name="Own"><RadioGroup ref={root} className="own" onPointerDown={pressed} aria-label="Paid" defaultValue="monthly" onValueChange={(plan) => note("own", plan)}>{plans}</RadioGroup></Case>
      <Given><Plans defaultValue="yearly" /></Given>
      <Case name="Held"><Plans value={plan} onValueChange={change} /></Case>
      <Case name="Default"><Plans defaultValue="monthly" /></Case>
      <Case name="Horizontal"><Plans defaultValue="monthly" orientation="horizontal" /></Case>
      <Case name="NothingSelected"><Plans /></Case>
      <Case name="Disabled"><Plans disabled defaultValue="monthly" onValueChange={(plan) => note("Disabled", plan)} /></Case>
      <Case name="ReadOnly"><Plans readOnly defaultValue="monthly" onValueChange={(plan) => note("ReadOnly", plan)} /></Case>
      <Case name="Invalid"><Field invalid><RadioGroup aria-label="Paid" defaultValue="monthly"><FieldItem><RadioLabel><Radio value="monthly" /> Monthly</RadioLabel></FieldItem><FieldItem><RadioLabel><Radio value="yearly" /> Yearly</RadioLabel></FieldItem></RadioGroup></Field></Case>
    </>
  );
}
