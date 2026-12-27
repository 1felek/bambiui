"use client";
import type * as React from "react";
import { Menu } from "@base-ui/react/menu";

type ShellProps = { children?: React.ReactNode; trigger?: Menu.Trigger.Props; position?: Menu.Positioner.Props; arrow?: boolean };

function Shell({ children, trigger, position, arrow, ...root }: ShellProps & Omit<Menu.Root.Props, "children">) {
  return (
    <Menu.Root {...root}>
      <Menu.Trigger className="bui-button" data-variant="outline" {...trigger}>
        {trigger?.children ?? "Actions"}
        <Chevron />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="bui-positioner" sideOffset={arrow ? 10 : 6} align="start" {...position}>
          <Menu.Popup className="bui-menu-popup">
            {arrow && <Menu.Arrow className="bui-menu-arrow" />}
            {children ?? (
              <>
                <Menu.Item className="bui-menu-item">Rename</Menu.Item>
                <Menu.Item className="bui-menu-item">Duplicate</Menu.Item>
                <Menu.Separator className="bui-menu-separator" />
                <Menu.Item className="bui-menu-item" data-tone="danger">Delete</Menu.Item>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export const Default = () => <Shell />;

export const WithGroups = () => (
  <Shell>
    <Menu.Group>
      <Menu.GroupLabel className="bui-menu-group-label">Project</Menu.GroupLabel>
      <Menu.Item className="bui-menu-item">Rename</Menu.Item>
      <Menu.Item className="bui-menu-item" disabled>Move</Menu.Item>
    </Menu.Group>
    <Menu.Separator className="bui-menu-separator" />
    <Menu.Group>
      <Menu.GroupLabel className="bui-menu-group-label">Team</Menu.GroupLabel>
      <Menu.Item className="bui-menu-item">Invite</Menu.Item>
    </Menu.Group>
  </Shell>
);

export const CheckboxItems = () => (
  <Shell>
    {["Rulers", "Grid"].map((name, index) => (
      <Menu.CheckboxItem key={name} className="bui-menu-item" defaultChecked={index === 0}>
        {name}
        <Menu.CheckboxItemIndicator className="bui-menu-item-indicator">
          <Check />
        </Menu.CheckboxItemIndicator>
      </Menu.CheckboxItem>
    ))}
  </Shell>
);

export const RadioItems = () => (
  <Shell>
    <Menu.RadioGroup defaultValue="date">
      {["date", "name", "size"].map((name) => (
        <Menu.RadioItem key={name} value={name} className="bui-menu-item">
          Sort by {name}
          <Menu.RadioItemIndicator className="bui-menu-item-indicator">
            <Check />
          </Menu.RadioItemIndicator>
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  </Shell>
);

export const Submenu = () => (
  <Shell>
    <Menu.Item className="bui-menu-item">Open</Menu.Item>
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger className="bui-menu-item">
        Export <span aria-hidden="true">›</span>
      </Menu.SubmenuTrigger>
      <Menu.Portal>
        <Menu.Positioner className="bui-positioner" sideOffset={2}>
          <Menu.Popup className="bui-menu-popup">
            <Menu.Item className="bui-menu-item">PDF</Menu.Item>
            <Menu.Item className="bui-menu-item">PNG</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.SubmenuRoot>
  </Shell>
);

export const Links = () => (
  <Shell>
    <Menu.LinkItem className="bui-menu-item" href="#docs">Docs</Menu.LinkItem>
    <Menu.LinkItem className="bui-menu-item" href="#releases">Releases</Menu.LinkItem>
  </Shell>
);

export const WithArrow = () => <Shell arrow position={{ align: "center" }} />;

export const OpenOnHover = () => <Shell trigger={{ openOnHover: true, children: "Hover" }} />;

export const RightSide = () => <Shell position={{ side: "right" }} trigger={{ children: "Right" }} />;

export const TopSide = () => <Shell position={{ side: "top" }} trigger={{ children: "Top" }} />;

export const Disabled = () => <Shell disabled />;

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
