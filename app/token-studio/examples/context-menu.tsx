"use client";
import * as React from "react";
import { ContextMenu } from "@base-ui/react/context-menu";
import { Menu } from "@base-ui/react/menu";

function Popup({ children, ...position }: ContextMenu.Positioner.Props) {
  return (
    <ContextMenu.Portal>
      <ContextMenu.Positioner className="bui-positioner" {...position}>
        <ContextMenu.Popup className="bui-menu-popup" aria-label="Actions">
          {children ?? (
            <>
              <ContextMenu.Item className="bui-menu-item">Copy</ContextMenu.Item>
              <ContextMenu.Item className="bui-menu-item">Paste</ContextMenu.Item>
              <ContextMenu.Separator className="bui-menu-separator" />
              <ContextMenu.Item className="bui-menu-item" data-tone="danger">Delete</ContextMenu.Item>
            </>
          )}
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  );
}

// The keyboard cannot reach the area, so a button opens a menu with the same actions. Keep such a route in your app.
function Shell({ children, disabled = false }: { children?: React.ReactNode; disabled?: boolean }) {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <ContextMenu.Root disabled={disabled}>
        <ContextMenu.Trigger className="bui-context-menu-area">Right click here</ContextMenu.Trigger>
        <Popup>{children}</Popup>
      </ContextMenu.Root>
      <Menu.Root disabled={disabled}>
        <Menu.Trigger className="bui-button" data-variant="outline" style={{ justifySelf: "start" }}>Actions</Menu.Trigger>
        <Popup sideOffset={6} align="start">{children}</Popup>
      </Menu.Root>
    </div>
  );
}

export const Default = () => <Shell />;

export const WithGroups = () => (
  <Shell>
    <ContextMenu.Group>
      <ContextMenu.GroupLabel className="bui-menu-group-label">Project</ContextMenu.GroupLabel>
      <ContextMenu.Item className="bui-menu-item">Rename</ContextMenu.Item>
      <ContextMenu.Item className="bui-menu-item" disabled>Move</ContextMenu.Item>
    </ContextMenu.Group>
    <ContextMenu.Separator className="bui-menu-separator" />
    <ContextMenu.Group>
      <ContextMenu.GroupLabel className="bui-menu-group-label">Team</ContextMenu.GroupLabel>
      <ContextMenu.Item className="bui-menu-item">Invite</ContextMenu.Item>
    </ContextMenu.Group>
  </Shell>
);

// The state is kept outside, because both menus show it.
export function CheckboxItems() {
  const [shown, setShown] = React.useState(["Rulers"]);
  return (
    <Shell>
      {["Rulers", "Grid"].map((name) => (
        <ContextMenu.CheckboxItem
          key={name}
          className="bui-menu-item"
          checked={shown.includes(name)}
          onCheckedChange={(checked) => setShown(checked ? [...shown, name] : shown.filter((other) => other !== name))}
        >
          {name}
          <ContextMenu.CheckboxItemIndicator className="bui-menu-item-indicator">
            <Check />
          </ContextMenu.CheckboxItemIndicator>
        </ContextMenu.CheckboxItem>
      ))}
    </Shell>
  );
}

export function RadioItems() {
  const [order, setOrder] = React.useState("date");
  return (
    <Shell>
      <ContextMenu.RadioGroup value={order} onValueChange={setOrder}>
        {["date", "name", "size"].map((name) => (
          <ContextMenu.RadioItem key={name} value={name} className="bui-menu-item">
            Sort by {name}
            <ContextMenu.RadioItemIndicator className="bui-menu-item-indicator">
              <Check />
            </ContextMenu.RadioItemIndicator>
          </ContextMenu.RadioItem>
        ))}
      </ContextMenu.RadioGroup>
    </Shell>
  );
}

export const Submenu = () => (
  <Shell>
    <ContextMenu.Item className="bui-menu-item">Open</ContextMenu.Item>
    <ContextMenu.SubmenuRoot>
      <ContextMenu.SubmenuTrigger className="bui-menu-item">
        Export <span aria-hidden="true">›</span>
      </ContextMenu.SubmenuTrigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner className="bui-positioner" sideOffset={2}>
          <ContextMenu.Popup className="bui-menu-popup">
            <ContextMenu.Item className="bui-menu-item">PDF</ContextMenu.Item>
            <ContextMenu.Item className="bui-menu-item">PNG</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.SubmenuRoot>
  </Shell>
);

export const Disabled = () => <Shell disabled />;

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
