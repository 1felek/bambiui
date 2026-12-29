"use client";
import * as React from "react";
import { Field } from "../components/bui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../components/bui/input-group";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

function Filter() {
  const [text, setText] = React.useState("Forest");
  const input = React.useRef<HTMLInputElement>(null);
  return <InputGroup><InputGroupInput ref={input} aria-label="Filter projects" value={text} onValueChange={setText} />{text && <InputGroupButton onClick={() => { setText(""); input.current?.focus(); }}>Clear</InputGroupButton>}</InputGroup>;
}
function Secret() {
  const [seen, setSeen] = React.useState(false);
  return <InputGroup><InputGroupInput aria-label="Secret" defaultValue="hills" type={seen ? "text" : "password"} /><InputGroupButton variant="soft" iconOnly aria-label={seen ? "Hide" : "Show"} onClick={() => setSeen(!seen)}>👁</InputGroupButton></InputGroup>;
}
const Price = (props: React.ComponentProps<typeof InputGroupInput>) => <InputGroup><InputGroupAddon>€</InputGroupAddon><InputGroupInput aria-label="Price" defaultValue={props.value === undefined ? "10" : undefined} {...props} /></InputGroup>;

export default function Page() {
  const [price, change] = useHeld("10");
  return (
    <>
      <Case name="Own"><InputGroup ref={root} className="own" onPointerDown={pressed}><InputGroupAddon variant="filled">€</InputGroupAddon><InputGroupInput aria-label="Price" defaultValue="10" onValueChange={(price) => note("own", price)} /></InputGroup></Case>
      <Given><Price defaultValue="a" /></Given>
      <Case name="Held"><Price value={price} onValueChange={change} /></Case>
      <Case name="Clearable"><Filter /></Case>
      <Case name="ShowPassword"><Secret /></Case>
      <Case name="Plain"><Price /></Case>
      <Case name="Disabled"><Price disabled onValueChange={(price) => note("Disabled", price)} /></Case>
      <Case name="ReadOnly"><Price readOnly onValueChange={(price) => note("ReadOnly", price)} /></Case>
      <Case name="Invalid"><Field invalid><Price /></Field></Case>
    </>
  );
}
