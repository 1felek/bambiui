"use client";
import { Toggle } from "../components/bui/toggle";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [on, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><Toggle ref={root} className={({ pressed: on }) => (on ? "own on" : "own")} onPointerDown={pressed} onPressedChange={(on) => note("own", on)}>Mute</Toggle></Case>
      <Given><Toggle defaultPressed>Mute</Toggle></Given>
      <Case name="Held"><Toggle pressed={on} onPressedChange={change}>Follow</Toggle></Case>
      <Case name="Default"><Toggle defaultPressed={false}>Pin</Toggle></Case>
      <Case name="Disabled"><Toggle disabled onPressedChange={(on) => note("Disabled", on)}>Mute</Toggle></Case>
      <Case name="ReadOnly"><Toggle data-readonly="">Mute</Toggle></Case>
    </>
  );
}
