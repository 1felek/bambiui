"use client";
import type * as React from "react";
import { Combobox } from "@base-ui/react/combobox";
import { Field } from "@base-ui/react/field";

const fruits = ["Apple", "Cherry", "Fig", "Grape", "Peach"];
const groups = [
  { label: "Stone fruit", items: ["Cherry", "Peach"] },
  { label: "Other", items: ["Apple", "Fig", "Grape"] },
];

const Item = (fruit: string) => (
  <Combobox.Item key={fruit} value={fruit} className="bui-combobox-item">
    {fruit}
    <Combobox.ItemIndicator className="bui-combobox-item-indicator">
      <Check />
    </Combobox.ItemIndicator>
  </Combobox.Item>
);

function Control() {
  return (
    <Combobox.InputGroup className="bui-combobox-control">
      <Combobox.Input className="bui-combobox-input" placeholder="Pick a fruit" aria-label="Fruit" />
      <Combobox.Clear className="bui-combobox-button" aria-label="Clear">×</Combobox.Clear>
      <Combobox.Trigger className="bui-combobox-button" aria-label="Show options">
        <Chevron />
      </Combobox.Trigger>
    </Combobox.InputGroup>
  );
}

function Popup({ search, children }: { search?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Combobox.Portal>
      <Combobox.Positioner className="bui-positioner" sideOffset={6}>
        {/* With the search field inside, the popup is a dialog and needs a name of its own. */}
        <Combobox.Popup className="bui-combobox-popup" aria-label={search ? "Pick a fruit" : undefined}>
          {search}
          <Combobox.Empty>
            <div className="bui-combobox-empty">No fruit found.</div>
          </Combobox.Empty>
          {children ?? <Combobox.List aria-label="Fruits">{Item}</Combobox.List>}
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

export const Default = () => (
  <Combobox.Root items={fruits} defaultValue="Fig">
    <Control />
    <Popup />
  </Combobox.Root>
);

export const Multiple = () => (
  <Combobox.Root items={fruits} multiple defaultValue={["Fig"]}>
    <Combobox.InputGroup className="bui-combobox-control">
      <Combobox.Chips className="bui-combobox-chips" aria-label="Selected fruits">
        <Combobox.Value>
          {(selected: string[]) =>
            selected.map((fruit) => (
              <Combobox.Chip key={fruit} className="bui-combobox-chip" aria-label={fruit}>
                {fruit}
                <Combobox.ChipRemove className="bui-combobox-chip-remove" aria-label={`Remove ${fruit}`}>
                  ×
                </Combobox.ChipRemove>
              </Combobox.Chip>
            ))
          }
        </Combobox.Value>
        <Combobox.Input className="bui-combobox-input" placeholder="Add fruit" aria-label="Fruits" />
      </Combobox.Chips>
    </Combobox.InputGroup>
    <Popup />
  </Combobox.Root>
);

export const Grouped = () => (
  <Combobox.Root items={groups}>
    <Control />
    <Popup>
      <Combobox.List aria-label="Fruits">
        {(group: (typeof groups)[number]) => (
          <Combobox.Group key={group.label} items={group.items}>
            <Combobox.GroupLabel className="bui-combobox-group-label">{group.label}</Combobox.GroupLabel>
            <Combobox.Collection>{Item}</Combobox.Collection>
          </Combobox.Group>
        )}
      </Combobox.List>
    </Popup>
  </Combobox.Root>
);

export const SearchInsidePopup = () => (
  <Combobox.Root items={fruits} defaultValue="Apple">
    <Combobox.Trigger className="bui-combobox-control" aria-label="Fruit">
      <Combobox.Value />
      <Chevron />
    </Combobox.Trigger>
    <Popup search={<Combobox.Input className="bui-combobox-search" placeholder="Search" aria-label="Search fruit" />} />
  </Combobox.Root>
);

export const AutoHighlight = () => (
  <Combobox.Root items={fruits} autoHighlight>
    <Control />
    <Popup />
  </Combobox.Root>
);

export const ReadOnly = () => (
  <Combobox.Root items={fruits} defaultValue="Fig" readOnly>
    <Control />
    <Popup />
  </Combobox.Root>
);

export const Disabled = () => (
  <Combobox.Root items={fruits} defaultValue="Fig" disabled>
    <Control />
    <Popup />
  </Combobox.Root>
);

export const Invalid = () => (
  <Field.Root invalid>
    <Combobox.Root items={fruits}>
      <Control />
      <Popup />
    </Combobox.Root>
  </Field.Root>
);

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
