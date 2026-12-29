"use client";
import { Field, FieldLabel } from "../components/bui/field";
import { Textarea, TextareaCount, TextareaFooter } from "../components/bui/textarea";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [text, change] = useHeld("Dear");
  return (
    <>
      <Case name="Own"><Field><FieldLabel>Letter</FieldLabel><Textarea ref={root} className="own" onPointerDown={pressed} rows={3} defaultValue="Dear" onValueChange={(text) => note("own", text)} /><TextareaFooter>Be kind. <TextareaCount>4 of 80</TextareaCount></TextareaFooter></Field></Case>
      <Given><Textarea aria-label="Letter" defaultValue="Deara" /></Given>
      <Case name="Held"><Textarea aria-label="Letter" value={text} onValueChange={change} /></Case>
      <Case name="Default"><Textarea aria-label="Note" autosize /></Case>
      <Case name="Plain"><Textarea aria-label="Letter" defaultValue="Dear" /></Case>
      <Case name="Disabled"><Textarea aria-label="Letter" disabled defaultValue="Dear" onValueChange={(text) => note("Disabled", text)} /></Case>
      <Case name="ReadOnly"><Textarea aria-label="Letter" readOnly defaultValue="Dear" onValueChange={(text) => note("ReadOnly", text)} /></Case>
      <Case name="Invalid"><Field invalid><Textarea aria-label="Letter" defaultValue="Dear" /></Field></Case>
    </>
  );
}
