"use client";
import type * as React from "react";
import { Field } from "@base-ui/react/field";
import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxClear, ComboboxCollection, ComboboxEmpty, ComboboxGroup, ComboboxGroupLabel, ComboboxInput,
  ComboboxInputGroup, ComboboxItem, ComboboxList, ComboboxPopup, ComboboxSearch, ComboboxTrigger, ComboboxValue, ComboboxValueTrigger,
} from "../combobox";

const fruits = ["Apple", "Cherry", "Fig", "Grape", "Peach"];
const groups = [
  { label: "Stone fruit", items: ["Cherry", "Peach"] },
  { label: "Other", items: ["Apple", "Fig", "Grape"] },
];

const Fruit = (fruit: string) => <ComboboxItem key={fruit} value={fruit}>{fruit}</ComboboxItem>;

const Control = () => (
  <ComboboxInputGroup>
    <ComboboxInput placeholder="Pick a fruit" aria-label="Fruit" />
    <ComboboxClear />
    <ComboboxTrigger />
  </ComboboxInputGroup>
);

const Fruits = ({ search, children }: { search?: React.ReactNode; children?: React.ReactNode }) => (
  // With the search field inside, the popup is a dialog and needs a name of its own.
  <ComboboxPopup aria-label={search ? "Pick a fruit" : undefined}>
    {search}
    <ComboboxEmpty>No fruit found.</ComboboxEmpty>
    {children ?? <ComboboxList aria-label="Fruits">{Fruit}</ComboboxList>}
  </ComboboxPopup>
);

export const Default = () => (
  <Combobox items={fruits} defaultValue="Fig">
    <Control />
    <Fruits />
  </Combobox>
);

export const Multiple = () => (
  <Combobox items={fruits} multiple defaultValue={["Fig"]}>
    <ComboboxInputGroup>
      <ComboboxChips aria-label="Selected fruits">
        <ComboboxValue>
          {(selected: string[]) =>
            selected.map((fruit) => (
              <ComboboxChip key={fruit} aria-label={fruit}>
                {fruit}
                <ComboboxChipRemove aria-label={`Remove ${fruit}`} />
              </ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxInput placeholder="Add fruit" aria-label="Fruits" />
      </ComboboxChips>
    </ComboboxInputGroup>
    <Fruits />
  </Combobox>
);

export const Grouped = () => (
  <Combobox items={groups}>
    <Control />
    <Fruits>
      <ComboboxList aria-label="Fruits">
        {(group: (typeof groups)[number]) => (
          <ComboboxGroup key={group.label} items={group.items}>
            <ComboboxGroupLabel>{group.label}</ComboboxGroupLabel>
            <ComboboxCollection>{Fruit}</ComboboxCollection>
          </ComboboxGroup>
        )}
      </ComboboxList>
    </Fruits>
  </Combobox>
);

export const SearchInsidePopup = () => (
  <Combobox items={fruits} defaultValue="Apple">
    <ComboboxValueTrigger aria-label="Fruit" />
    <Fruits search={<ComboboxSearch placeholder="Search" aria-label="Search fruit" />} />
  </Combobox>
);

export const AutoHighlight = () => (
  <Combobox items={fruits} autoHighlight>
    <Control />
    <Fruits />
  </Combobox>
);

export const ReadOnly = () => (
  <Combobox items={fruits} defaultValue="Fig" readOnly>
    <Control />
    <Fruits />
  </Combobox>
);

export const Disabled = () => (
  <Combobox items={fruits} defaultValue="Fig" disabled>
    <Control />
    <Fruits />
  </Combobox>
);

export const Invalid = () => (
  <Field.Root invalid>
    <Combobox items={fruits}>
      <Control />
      <Fruits />
    </Combobox>
  </Field.Root>
);
