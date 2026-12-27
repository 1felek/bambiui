"use client";
import * as React from "react";
import { Button } from "@base-ui/react/button";
import { Field } from "@base-ui/react/field";
import { Input } from "@base-ui/react/input";
import { Menu } from "@base-ui/react/menu";

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);
const search = "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9M10.5 10.5l3 3";
const mail = "M2 3.5h12v9H2zM2 4l6 5 6-5";
const cross = "m4 4 8 8m0-8-8 8";

export const Default = () => (
  <div className="bui-input-group">
    <span className="bui-input-group-addon"><Icon path={search} /></span>
    <Input className="bui-input" type="search" placeholder="Search projects" aria-label="Search projects" />
  </div>
);

export const IconAtEnd = () => (
  <div className="bui-input-group">
    <Input className="bui-input" type="email" placeholder="deniz@example.com" aria-label="Email" />
    <span className="bui-input-group-addon"><Icon path={mail} /></span>
  </div>
);

export const TextOnBothSides = () => (
  <div className="bui-input-group">
    <span className="bui-input-group-addon" aria-hidden="true">$</span>
    <Input className="bui-input" inputMode="decimal" defaultValue="48.00" aria-label="Price in US dollars" />
    <span className="bui-input-group-addon" aria-hidden="true">USD</span>
  </div>
);

export const FilledAddon = () => (
  <div className="bui-input-group">
    <span className="bui-input-group-addon" data-variant="filled" aria-hidden="true">https://</span>
    <Input className="bui-input" defaultValue="forest.house" aria-label="Site address, without https://" />
  </div>
);

export const WithButton = () => (
  <div className="bui-input-group">
    <Input className="bui-input" type="email" placeholder="Add people" aria-label="Email to invite" />
    <Button className="bui-button bui-input-group-button" data-variant="soft">Invite</Button>
  </div>
);

export function Clearable() {
  const [value, setValue] = React.useState("Forest");
  const input = React.useRef<HTMLInputElement>(null);
  return (
    <div className="bui-input-group">
      <span className="bui-input-group-addon"><Icon path={search} /></span>
      <Input className="bui-input" ref={input} value={value} onValueChange={setValue} placeholder="Filter" aria-label="Filter projects" />
      {value && (
        <Button className="bui-button bui-input-group-button" data-variant="ghost" data-icon="" aria-label="Clear" onClick={() => { setValue(""); input.current?.focus(); }}>
          <Icon path={cross} />
        </Button>
      )}
    </div>
  );
}

export function ShowPassword() {
  const [shown, setShown] = React.useState(false);
  return (
    <div className="bui-input-group">
      <Input className="bui-input" type={shown ? "text" : "password"} defaultValue="forest-house" aria-label="Password" />
      <Button className="bui-button bui-input-group-button" data-variant="ghost" onClick={() => setShown(!shown)}>
        {shown ? "Hide" : "Show"}
      </Button>
    </div>
  );
}

export const WithShortcut = () => (
  <div className="bui-input-group">
    <span className="bui-input-group-addon"><Icon path={search} /></span>
    <Input className="bui-input" placeholder="Go to page" aria-label="Go to page" aria-keyshortcuts="/" />
    <span className="bui-input-group-addon" aria-hidden="true"><kbd className="bui-kbd">/</kbd></span>
  </div>
);

export const Loading = () => (
  <div className="bui-input-group">
    <Input className="bui-input" defaultValue="forest-house" aria-label="Workspace name" />
    <span className="bui-input-group-addon" role="status">
      <span className="bui-spinner" data-size="small" aria-hidden="true" />Checking
    </span>
  </div>
);

export function WithMenu() {
  const [scope, setScope] = React.useState("All");
  return (
    <div className="bui-input-group">
      <Input className="bui-input" placeholder="Search" aria-label={`Search in ${scope.toLowerCase()}`} />
      <Menu.Root>
        <Menu.Trigger className="bui-button bui-input-group-button" data-variant="ghost" aria-label={`Search in: ${scope}`}>
          {scope}<Icon path="m4 6 4 4 4-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner className="bui-positioner" sideOffset={8} align="end">
            <Menu.Popup className="bui-menu-popup">
              {["All", "Projects", "People"].map((name) => (
                <Menu.Item className="bui-menu-item" key={name} onClick={() => setScope(name)}>{name}</Menu.Item>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}

// Sending empties the field and disables the button. It stays focusable, so focus is not lost.
export function WithTextarea() {
  const [text, setText] = React.useState("");
  return (
    <div className="bui-input-group">
      <Input className="bui-input" render={<textarea rows={3} />} value={text} onValueChange={setText} maxLength={200} placeholder="Write a comment" aria-label="Comment" />
      <div className="bui-input-group-addon" data-align="block">
        <span>{200 - text.length} left</span>
        <Button className="bui-button bui-input-group-button bui-input-group-end" disabled={!text.trim()} focusableWhenDisabled onClick={() => setText("")}>Send</Button>
      </div>
    </div>
  );
}

export const HeaderAbove = () => (
  <div className="bui-input-group">
    <div className="bui-input-group-addon" data-align="block">
      <span>notes.md</span>
      <Button className="bui-button bui-input-group-button bui-input-group-end" data-variant="ghost">Copy</Button>
    </div>
    <Input className="bui-input" render={<textarea rows={3} />} defaultValue="Order oak for the stairs." aria-label="notes.md" />
  </div>
);

export const ReadOnly = () => (
  <div className="bui-input-group">
    <span className="bui-input-group-addon" data-variant="filled">https://</span>
    <Input className="bui-input" defaultValue="forest.house" readOnly aria-label="Site address" />
  </div>
);

export const Invalid = () => (
  <Field.Root invalid>
    <div className="bui-input-group">
      <span className="bui-input-group-addon"><Icon path={mail} /></span>
      <Input className="bui-input" defaultValue="deniz@" aria-label="Email" />
    </div>
  </Field.Root>
);

export const Disabled = () => (
  <div className="bui-input-group">
    <span className="bui-input-group-addon" data-variant="filled">https://</span>
    <Input className="bui-input" defaultValue="forest.house" disabled aria-label="Site address" />
  </div>
);
