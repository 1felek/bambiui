"use client";
import * as React from "react";
import { Button } from "../button";
import {
  ContextMenu, ContextMenuArea, ContextMenuCheckboxItem, ContextMenuGroup, ContextMenuGroupLabel, ContextMenuItem, ContextMenuPopup, ContextMenuRadioGroup, ContextMenuRadioItem, ContextMenuSeparator,
  ContextMenuSubmenu, ContextMenuSubmenuPopup, ContextMenuSubmenuTrigger,
} from "../context-menu";
import { Menu, MenuPopup, MenuTrigger } from "../menu";

const actions = (
  <>
    <ContextMenuItem>Copy</ContextMenuItem>
    <ContextMenuItem>Paste</ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem tone="danger">Delete</ContextMenuItem>
  </>
);

// The keyboard cannot reach the area, so a button opens a menu with the same actions. Keep such a route in your app.
function Shell({ children = actions, disabled = false }: { children?: React.ReactNode; disabled?: boolean }) {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <ContextMenu disabled={disabled}>
        <ContextMenuArea>Right click here</ContextMenuArea>
        <ContextMenuPopup aria-label="Actions">{children}</ContextMenuPopup>
      </ContextMenu>
      <Menu disabled={disabled}>
        <MenuTrigger render={<Button variant="outline" />} style={{ justifySelf: "start" }}>Actions</MenuTrigger>
        <MenuPopup align="start" aria-label="Actions">{children}</MenuPopup>
      </Menu>
    </div>
  );
}

export const Default = () => <Shell />;

export const WithGroups = () => (
  <Shell>
    <ContextMenuGroup>
      <ContextMenuGroupLabel>Project</ContextMenuGroupLabel>
      <ContextMenuItem>Rename</ContextMenuItem>
      <ContextMenuItem disabled>Move</ContextMenuItem>
    </ContextMenuGroup>
    <ContextMenuSeparator />
    <ContextMenuGroup>
      <ContextMenuGroupLabel>Team</ContextMenuGroupLabel>
      <ContextMenuItem>Invite</ContextMenuItem>
    </ContextMenuGroup>
  </Shell>
);

// The state is kept outside, because both menus show it.
export function CheckboxItems() {
  const [shown, setShown] = React.useState(["Rulers"]);
  return (
    <Shell>
      {["Rulers", "Grid"].map((name) => (
        <ContextMenuCheckboxItem
          key={name}
          checked={shown.includes(name)}
          onCheckedChange={(checked) => setShown(checked ? [...shown, name] : shown.filter((other) => other !== name))}
        >
          {name}
        </ContextMenuCheckboxItem>
      ))}
    </Shell>
  );
}

export function RadioItems() {
  const [order, setOrder] = React.useState("date");
  return (
    <Shell>
      <ContextMenuRadioGroup value={order} onValueChange={setOrder}>
        {["date", "name", "size"].map((name) => (
          <ContextMenuRadioItem key={name} value={name}>Sort by {name}</ContextMenuRadioItem>
        ))}
      </ContextMenuRadioGroup>
    </Shell>
  );
}

export const Submenu = () => (
  <Shell>
    <ContextMenuItem>Open</ContextMenuItem>
    <ContextMenuSubmenu>
      <ContextMenuSubmenuTrigger>Export</ContextMenuSubmenuTrigger>
      <ContextMenuSubmenuPopup>
        <ContextMenuItem>PDF</ContextMenuItem>
        <ContextMenuItem>PNG</ContextMenuItem>
      </ContextMenuSubmenuPopup>
    </ContextMenuSubmenu>
  </Shell>
);

export const Disabled = () => <Shell disabled />;
