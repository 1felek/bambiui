"use client";
import { Autocomplete, AutocompleteEmpty, AutocompleteInput, AutocompleteItem, AutocompleteList, AutocompletePopup } from "../components/bui/autocomplete";
import { Field } from "../components/bui/field";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

const tags = ["accessibility", "bug", "design", "docs"];
const found = <><AutocompleteEmpty>A new tag.</AutocompleteEmpty><AutocompleteList>{(tag: string) => <AutocompleteItem key={tag} value={tag}>{tag}</AutocompleteItem>}</AutocompleteList></>;
type TagProps = { mode?: "both"; value?: string; defaultValue?: string; onValueChange?: (text: string) => void; disabled?: boolean; readOnly?: boolean };
const Tag = (props: TagProps) => <Autocomplete items={tags} {...props}><AutocompleteInput aria-label="Search tags" /><AutocompletePopup>{found}</AutocompletePopup></Autocomplete>;

export default function Page() {
  const [text, change] = useHeld("");
  return (
    <>
      <Case name="Own"><Autocomplete items={tags} onValueChange={(text) => note("own", text)}><AutocompleteInput aria-label="Tag" /><AutocompletePopup ref={root} className="own" onPointerDown={pressed}>{found}</AutocompletePopup></Autocomplete></Case>
      <Given><Tag defaultValue="b" /></Given>
      <Case name="Held"><Tag value={text} onValueChange={change} /></Case>
      <Case name="Default"><Tag /></Case>
      <Case name="InlineCompletion"><Tag mode="both" /></Case>
      <Case name="Plain"><Tag defaultValue="bug" /></Case>
      <Case name="Disabled"><Tag disabled defaultValue="bug" onValueChange={(text) => note("Disabled", text)} /></Case>
      <Case name="ReadOnly"><Tag readOnly defaultValue="bug" onValueChange={(text) => note("ReadOnly", text)} /></Case>
      <Case name="Invalid"><Field invalid><Tag defaultValue="bug" /></Field></Case>
      <Placed>{(container) => <Autocomplete items={tags} openOnInputClick><AutocompleteInput aria-label="Tag" /><AutocompletePopup side="right" sideOffset={14} portal={{ container }}>{found}</AutocompletePopup></Autocomplete>}</Placed>
    </>
  );
}
