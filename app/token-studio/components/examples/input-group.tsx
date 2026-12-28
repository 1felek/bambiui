"use client";
import * as React from "react";
import { Field } from "@base-ui/react/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../input-group";
import { Kbd } from "../kbd";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../menu";
import { Spinner } from "../spinner";

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);
const search = "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9M10.5 10.5l3 3";
const mail = "M2 3.5h12v9H2zM2 4l6 5 6-5";
const cross = "m4 4 8 8m0-8-8 8";

export const Default = () => (
  <InputGroup>
    <InputGroupAddon><Icon path={search} /></InputGroupAddon>
    <InputGroupInput type="search" placeholder="Search projects" aria-label="Search projects" />
  </InputGroup>
);

export const IconAtEnd = () => (
  <InputGroup>
    <InputGroupInput type="email" placeholder="deniz@example.com" aria-label="Email" />
    <InputGroupAddon><Icon path={mail} /></InputGroupAddon>
  </InputGroup>
);

export const TextOnBothSides = () => (
  <InputGroup>
    <InputGroupAddon aria-hidden="true">$</InputGroupAddon>
    <InputGroupInput inputMode="decimal" defaultValue="48.00" aria-label="Price in US dollars" />
    <InputGroupAddon aria-hidden="true">USD</InputGroupAddon>
  </InputGroup>
);

export const FilledAddon = () => (
  <InputGroup>
    <InputGroupAddon variant="filled" aria-hidden="true">https://</InputGroupAddon>
    <InputGroupInput defaultValue="forest.house" aria-label="Site address, without https://" />
  </InputGroup>
);

export const WithButton = () => (
  <InputGroup>
    <InputGroupInput type="email" placeholder="Add people" aria-label="Email to invite" />
    <InputGroupButton variant="soft">Invite</InputGroupButton>
  </InputGroup>
);

export function Clearable() {
  const [value, setValue] = React.useState("Forest");
  const input = React.useRef<HTMLInputElement>(null);
  return (
    <InputGroup>
      <InputGroupAddon><Icon path={search} /></InputGroupAddon>
      <InputGroupInput ref={input} value={value} onValueChange={setValue} placeholder="Filter" aria-label="Filter projects" />
      {value && (
        <InputGroupButton variant="ghost" iconOnly aria-label="Clear" onClick={() => { setValue(""); input.current?.focus(); }}>
          <Icon path={cross} />
        </InputGroupButton>
      )}
    </InputGroup>
  );
}

export function ShowPassword() {
  const [shown, setShown] = React.useState(false);
  return (
    <InputGroup>
      <InputGroupInput type={shown ? "text" : "password"} defaultValue="forest-house" aria-label="Password" />
      <InputGroupButton variant="ghost" onClick={() => setShown(!shown)}>
        {shown ? "Hide" : "Show"}
      </InputGroupButton>
    </InputGroup>
  );
}

export const WithShortcut = () => (
  <InputGroup>
    <InputGroupAddon><Icon path={search} /></InputGroupAddon>
    <InputGroupInput placeholder="Go to page" aria-label="Go to page" aria-keyshortcuts="/" />
    <InputGroupAddon aria-hidden="true"><Kbd>/</Kbd></InputGroupAddon>
  </InputGroup>
);

export const Loading = () => (
  <InputGroup>
    <InputGroupInput defaultValue="forest-house" aria-label="Workspace name" />
    <InputGroupAddon role="status">
      <Spinner size="small" />Checking
    </InputGroupAddon>
  </InputGroup>
);

export function WithMenu() {
  const [scope, setScope] = React.useState("All");
  return (
    <InputGroup>
      <InputGroupInput placeholder="Search" aria-label={`Search in ${scope.toLowerCase()}`} />
      <Menu>
        <MenuTrigger render={<InputGroupButton variant="ghost" />} aria-label={`Search in: ${scope}`}>
          {scope}<Icon path="m4 6 4 4 4-4" />
        </MenuTrigger>
        <MenuPopup align="end" sideOffset={8}>
          {["All", "Projects", "People"].map((name) => (
            <MenuItem key={name} onClick={() => setScope(name)}>{name}</MenuItem>
          ))}
        </MenuPopup>
      </Menu>
    </InputGroup>
  );
}

// Sending empties the field and disables the button. It stays focusable, so focus is not lost.
export function WithTextarea() {
  const [text, setText] = React.useState("");
  return (
    <InputGroup>
      <InputGroupInput render={<textarea rows={3} />} value={text} onValueChange={setText} maxLength={200} placeholder="Write a comment" aria-label="Comment" />
      <InputGroupAddon align="block">
        <span>{200 - text.length} left</span>
        <InputGroupButton end disabled={!text.trim()} focusableWhenDisabled onClick={() => setText("")}>Send</InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

export const HeaderAbove = () => (
  <InputGroup>
    <InputGroupAddon align="block">
      <span>notes.md</span>
      <InputGroupButton end variant="ghost">Copy</InputGroupButton>
    </InputGroupAddon>
    <InputGroupInput render={<textarea rows={3} />} defaultValue="Order oak for the stairs." aria-label="notes.md" />
  </InputGroup>
);

export const ReadOnly = () => (
  <InputGroup>
    <InputGroupAddon variant="filled">https://</InputGroupAddon>
    <InputGroupInput defaultValue="forest.house" readOnly aria-label="Site address" />
  </InputGroup>
);

export const Invalid = () => (
  <Field.Root invalid>
    <InputGroup>
      <InputGroupAddon><Icon path={mail} /></InputGroupAddon>
      <InputGroupInput defaultValue="deniz@" aria-label="Email" />
    </InputGroup>
  </Field.Root>
);

export const Disabled = () => (
  <InputGroup>
    <InputGroupAddon variant="filled">https://</InputGroupAddon>
    <InputGroupInput defaultValue="forest.house" disabled aria-label="Site address" />
  </InputGroup>
);
