"use client";
import { Field, FieldControl, FieldLabel } from "../components/bui/field";
import { Fieldset, FieldsetLegend } from "../components/bui/fieldset";
import { Case, note, pressed, root } from "../kit";

const Two = ({ names, name }: { names: string[]; name: string }) => <>{names.map((label) => <Field key={label}><FieldLabel>{label}</FieldLabel><FieldControl onValueChange={(text) => note(name, text)} /></Field>)}</>;

export default function Page() {
  return (
    <>
      <Case name="Own"><Fieldset ref={root} className="own" onPointerDown={pressed}><FieldsetLegend>Delivery</FieldsetLegend><Two name="own" names={["Street"]} /></Fieldset></Case>
      <Case name="Default"><Fieldset><FieldsetLegend>Invoice to</FieldsetLegend><Two name="default" names={["Company", "Tax ID"]} /></Fieldset></Case>
      <Case name="Disabled"><Fieldset disabled><FieldsetLegend>Delivery</FieldsetLegend><Two name="Disabled" names={["Street"]} /></Fieldset></Case>
    </>
  );
}
