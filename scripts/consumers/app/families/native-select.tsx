"use client";
import { Field } from "../components/bui/field";
import { NativeSelect, type NativeSelectProps } from "../components/bui/native-select";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const states = <><option>Open</option><option>Closed</option></>;
const State = (props: NativeSelectProps) => <NativeSelect aria-label="State" {...props}>{states}</NativeSelect>;

export default function Page() {
  const [state, change] = useHeld("Open");
  return (
    <>
      <Case name="Own"><NativeSelect ref={root} className="own" onPointerDown={pressed} aria-label="State" size="small" defaultValue="Open" onChange={(event) => note("own", event.currentTarget.value)}>{states}</NativeSelect></Case>
      <Given><State defaultValue="Closed" /></Given>
      <Case name="Held"><State value={state} onChange={(event) => change(event.currentTarget.value)} /></Case>
      <Case name="Multiple"><NativeSelect multiple htmlSize={3} defaultValue={["Art"]} aria-label="Topics"><option>Art</option><option>Music</option><option>Film</option></NativeSelect></Case>
      <Case name="Plain"><State /></Case>
      <Case name="Disabled"><State disabled onChange={(event) => note("Disabled", event.currentTarget.value)} /></Case>
      <Case name="Invalid"><Field invalid><State /></Field></Case>
    </>
  );
}
