"use client";
import type * as React from "react";
import { Field as FormField } from "@base-ui/react/field";
import {
  Autocomplete, AutocompleteCollection, AutocompleteEmpty, AutocompleteGroup, AutocompleteGroupLabel, AutocompleteInput, AutocompleteItem, AutocompleteList, AutocompletePopup,
  type AutocompleteInputProps,
} from "../autocomplete";

const tags = ["accessibility", "animation", "bug", "design", "docs", "feature"];
const groups = [
  { label: "Work", items: ["bug", "docs", "feature"] },
  { label: "Look", items: ["animation", "design"] },
];

const Item = (tag: string) => <AutocompleteItem key={tag} value={tag}>{tag}</AutocompleteItem>;

const Field = (props: AutocompleteInputProps) => <AutocompleteInput placeholder="Search tags" aria-label="Search tags" {...props} />;

const Popup = ({ children }: { children?: React.ReactNode }) => (
  <AutocompletePopup>
    <AutocompleteEmpty>No tags found.</AutocompleteEmpty>
    {children ?? <AutocompleteList aria-label="Tags">{Item}</AutocompleteList>}
  </AutocompletePopup>
);

export const Default = () => (
  <Autocomplete items={tags}>
    <Field />
    <Popup />
  </Autocomplete>
);

export const OpenOnClick = () => (
  <Autocomplete items={tags} openOnInputClick>
    <Field />
    <Popup />
  </Autocomplete>
);

export const AutoHighlight = () => (
  <Autocomplete items={tags} autoHighlight>
    <Field />
    <Popup />
  </Autocomplete>
);

// Fills in the highlighted tag while you move through the list.
export const InlineCompletion = () => (
  <Autocomplete items={tags} mode="both">
    <Field />
    <Popup />
  </Autocomplete>
);

export const LimitedResults = () => (
  <Autocomplete items={tags} limit={3} openOnInputClick>
    <Field />
    <Popup />
  </Autocomplete>
);

export const Grouped = () => (
  <Autocomplete items={groups} openOnInputClick>
    <Field />
    <Popup>
      <AutocompleteList aria-label="Tags">
        {(group: (typeof groups)[number]) => (
          <AutocompleteGroup key={group.label} items={group.items}>
            <AutocompleteGroupLabel>{group.label}</AutocompleteGroupLabel>
            <AutocompleteCollection>{Item}</AutocompleteCollection>
          </AutocompleteGroup>
        )}
      </AutocompleteList>
    </Popup>
  </Autocomplete>
);

export const ReadOnly = () => (
  <Autocomplete items={tags} defaultValue="design" readOnly>
    <Field />
    <Popup />
  </Autocomplete>
);

export const Disabled = () => (
  <Autocomplete items={tags} disabled>
    <Field />
    <Popup />
  </Autocomplete>
);

export const Invalid = () => (
  <FormField.Root invalid>
    <Autocomplete items={tags}>
      <Field />
      <Popup />
    </Autocomplete>
  </FormField.Root>
);
