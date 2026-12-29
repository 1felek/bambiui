"use client";
import { Field } from "../components/bui/field";
import { Switch, SwitchLabel } from "../components/bui/switch";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [on, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><SwitchLabel>Quiet hours <Switch ref={root} className="own" onPointerDown={pressed} onCheckedChange={(on) => note("own", on)} /></SwitchLabel></Case>
      <Given><Switch aria-label="Backups" defaultChecked /></Given>
      <Case name="Held"><Switch aria-label="Backups" checked={on} onCheckedChange={change} /></Case>
      <Case name="Off"><SwitchLabel><Switch name="mail" /> Mail me</SwitchLabel></Case>
      <Case name="ReadOnly"><Switch aria-label="Backups" readOnly onCheckedChange={(on) => note("ReadOnly", on)} /></Case>
      <Case name="InField"><Field><Switch aria-label="Backups" /></Field></Case>
      <Case name="Disabled"><Switch aria-label="Backups" disabled onCheckedChange={(on) => note("Disabled", on)} /></Case>
      <Case name="Invalid"><Field invalid><Switch aria-label="Backups" /></Field></Case>
    </>
  );
}
