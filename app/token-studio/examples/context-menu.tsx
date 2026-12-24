"use client";
import type * as React from "react";
import { ContextMenu } from "@base-ui/react/context-menu";

function Shell({ children, ...root }: { children?: React.ReactNode } & Omit<ContextMenu.Root.Props, "children">) {
  return (
    <ContextMenu.Root {...root}>
      <ContextMenu.Trigger className="bui-context-menu-area">Right click here</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner className="bui-positioner">
          <ContextMenu.Popup className="bui-menu-popup">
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
    </ContextMenu.Root>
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

export const CheckboxItems = () => (
  <Shell>
    {["Rulers", "Grid"].map((name, index) => (
      <ContextMenu.CheckboxItem key={name} className="bui-menu-item" defaultChecked={index === 0}>
        {name}
        <ContextMenu.CheckboxItemIndicator className="bui-menu-item-indicator">
          <Check />
        </ContextMenu.CheckboxItemIndicator>
      </ContextMenu.CheckboxItem>
    ))}
  </Shell>
);

export const RadioItems = () => (
  <Shell>
    <ContextMenu.RadioGroup defaultValue="date">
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
