"use client";
import type * as React from "react";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { Field as FormField } from "@base-ui/react/field";

const tags = ["accessibility", "animation", "bug", "design", "docs", "feature"];
const groups = [
  { label: "Work", items: ["bug", "docs", "feature"] },
  { label: "Look", items: ["animation", "design"] },
];

const Item = (tag: string) => (
  <Autocomplete.Item key={tag} value={tag} className="bui-autocomplete-item">
    {tag}
  </Autocomplete.Item>
);

const Field = (props: Autocomplete.Input.Props) => (
  <Autocomplete.Input className="bui-autocomplete-input" placeholder="Search tags" aria-label="Search tags" {...props} />
);

function Popup({ children }: { children?: React.ReactNode }) {
  return (
    <Autocomplete.Portal>
      <Autocomplete.Positioner className="bui-positioner" sideOffset={6}>
        <Autocomplete.Popup className="bui-autocomplete-popup">
          <Autocomplete.Empty>
            <div className="bui-autocomplete-empty">No tags found.</div>
          </Autocomplete.Empty>
          {children ?? <Autocomplete.List aria-label="Tags">{Item}</Autocomplete.List>}
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  );
}

export const Default = () => (
  <Autocomplete.Root items={tags}>
    <Field />
    <Popup />
  </Autocomplete.Root>
);

export const OpenOnClick = () => (
  <Autocomplete.Root items={tags} openOnInputClick>
    <Field />
    <Popup />
  </Autocomplete.Root>
);

export const AutoHighlight = () => (
  <Autocomplete.Root items={tags} autoHighlight>
    <Field />
    <Popup />
  </Autocomplete.Root>
);

// Fills in the highlighted tag while you move through the list.
export const InlineCompletion = () => (
  <Autocomplete.Root items={tags} mode="both">
    <Field />
    <Popup />
  </Autocomplete.Root>
);

export const LimitedResults = () => (
  <Autocomplete.Root items={tags} limit={3} openOnInputClick>
    <Field />
    <Popup />
  </Autocomplete.Root>
);

export const Grouped = () => (
  <Autocomplete.Root items={groups} openOnInputClick>
    <Field />
    <Popup>
      <Autocomplete.List aria-label="Tags">
        {(group: (typeof groups)[number]) => (
          <Autocomplete.Group key={group.label} items={group.items}>
            <Autocomplete.GroupLabel className="bui-autocomplete-group-label">{group.label}</Autocomplete.GroupLabel>
            <Autocomplete.Collection>{Item}</Autocomplete.Collection>
          </Autocomplete.Group>
        )}
      </Autocomplete.List>
    </Popup>
  </Autocomplete.Root>
);

export const ReadOnly = () => (
  <Autocomplete.Root items={tags} defaultValue="design" readOnly>
    <Field />
    <Popup />
  </Autocomplete.Root>
);

export const Disabled = () => (
  <Autocomplete.Root items={tags} disabled>
    <Field />
    <Popup />
  </Autocomplete.Root>
);

export const Invalid = () => (
  <FormField.Root invalid>
    <Autocomplete.Root items={tags}>
      <Field />
      <Popup />
    </Autocomplete.Root>
  </FormField.Root>
);
