"use client";
import { Field } from "../components/bui/field";
import { Input } from "../components/bui/input";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [name, change] = useHeld("Forest");
  return (
    <>
      <Case name="Own"><Input ref={root} className="own" onPointerDown={pressed} aria-label="Project" defaultValue="Forest" onValueChange={(text) => note("own", text)} /></Case>
      <Given><Input aria-label="Project" defaultValue="a" /></Given>
      <Case name="Held"><Input aria-label="Project" value={name} onValueChange={change} /></Case>
      <Case name="Default"><Input type="search" placeholder="All projects" aria-label="Search projects" /></Case>
      <Case name="ReadOnly"><Input readOnly aria-label="Invoice" defaultValue="INV-0042" onValueChange={(text) => note("ReadOnly", text)} /></Case>
      <Case name="Disabled"><Input disabled aria-label="Project" defaultValue="Forest" onValueChange={(text) => note("Disabled", text)} /></Case>
      <Case name="Invalid"><Field invalid><Input aria-label="Project" defaultValue="Forest" /></Field></Case>
    </>
  );
}
