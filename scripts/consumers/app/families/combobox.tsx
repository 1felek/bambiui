"use client";
import * as React from "react";
import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxClear, ComboboxCollection, ComboboxEmpty, ComboboxGroup, ComboboxGroupLabel, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList, ComboboxPopup,
  ComboboxSearch, ComboboxTrigger, ComboboxValue, ComboboxValueTrigger, type ComboboxPopupProps,
} from "../components/bui/combobox";
import { Field } from "../components/bui/field";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

const fruits = ["Apple", "Fig", "Cherry"];
const baskets = [{ name: "Red", items: ["Apple", "Cherry"] }, { name: "Other", items: ["Fig"] }];
const Fruit = (fruit: string) => <ComboboxItem key={fruit} value={fruit}>{fruit}</ComboboxItem>;
const Control = () => <ComboboxInputGroup><ComboboxInput aria-label="Fruit" /><ComboboxClear /><ComboboxTrigger /></ComboboxInputGroup>;
const found = <><ComboboxEmpty>Not in season.</ComboboxEmpty><ComboboxList>{Fruit}</ComboboxList></>;
const Popup = ({ children, ...props }: ComboboxPopupProps) => <ComboboxPopup {...props}>{children}{found}</ComboboxPopup>;
type PickProps = Omit<React.ComponentProps<typeof Combobox<string>>, "children" | "items">;
const Pick = (props: PickProps) => <Combobox items={fruits} autoHighlight {...props}><Control /><Popup /></Combobox>;

export default function Page() {
  const [fruit, change] = useHeld<string | null>(null);
  return (
    <>
      <Case name="Own"><Combobox items={fruits} autoHighlight onValueChange={(fruit) => note("own", fruit)}><Control /><ComboboxPopup ref={root} className="own" onPointerDown={pressed}>{found}</ComboboxPopup></Combobox></Case>
      <Given><Pick defaultValue="Cherry" /></Given>
      <Case name="Held"><Pick value={fruit} onValueChange={change} /></Case>
      <Case name="Default"><Pick defaultValue="Fig" autoHighlight={false} /></Case>
      <Case name="Grouped">
        <Combobox items={baskets}>
          <Control />
          <ComboboxPopup>
            <ComboboxEmpty>Not in season.</ComboboxEmpty>
            <ComboboxList>{(basket: (typeof baskets)[number]) => <ComboboxGroup key={basket.name} items={basket.items}><ComboboxGroupLabel>{basket.name}</ComboboxGroupLabel><ComboboxCollection>{Fruit}</ComboboxCollection></ComboboxGroup>}</ComboboxList>
          </ComboboxPopup>
        </Combobox>
      </Case>
      <Case name="AutoHighlight"><Pick /></Case>
      <Case name="Multiple">
        <Combobox items={fruits} multiple defaultValue={["Fig"]} onValueChange={(fruits) => note("several", fruits)}>
          <ComboboxInputGroup>
            <ComboboxChips aria-label="In the basket">
              <ComboboxValue>{(fruits: string[]) => fruits.map((fruit) => <ComboboxChip key={fruit}>{fruit}<ComboboxChipRemove aria-label={`Take out ${fruit}`}><svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" /></svg></ComboboxChipRemove></ComboboxChip>)}</ComboboxValue>
              <ComboboxInput aria-label="Fruits" />
            </ComboboxChips>
          </ComboboxInputGroup>
          <Popup />
        </Combobox>
      </Case>
      <Case name="SearchInsidePopup"><Combobox items={fruits} defaultValue="Fig"><ComboboxValueTrigger aria-label="Fruit" /><Popup aria-label="Choose a fruit"><ComboboxSearch aria-label="Search fruit" /></Popup></Combobox></Case>
      <Case name="Plain"><Pick defaultValue="Fig" /></Case>
      <Case name="Disabled"><Pick disabled defaultValue="Fig" onValueChange={(fruit) => note("Disabled", fruit)} /></Case>
      <Case name="ReadOnly"><Pick readOnly defaultValue="Fig" onValueChange={(fruit) => note("ReadOnly", fruit)} /></Case>
      <Case name="Invalid"><Field invalid><Pick defaultValue="Fig" /></Field></Case>
      <Placed>{(container) => <Combobox items={fruits}><Control /><Popup side="right" sideOffset={14} portal={{ container }} /></Combobox>}</Placed>
    </>
  );
}
