"use client";
import type * as React from "react";
import { Button } from "../button";
import {
  Menu, MenuCheckboxItem, MenuGroup, MenuGroupLabel, MenuItem, MenuLinkItem, MenuPopup, MenuRadioGroup, MenuRadioItem, MenuSeparator,
  MenuSubmenu, MenuSubmenuPopup, MenuSubmenuTrigger, MenuTrigger, type MenuPopupProps,
} from "../menu";

type ActionsProps = Omit<React.ComponentProps<typeof Menu>, "children"> & Pick<MenuPopupProps, "children" | "side" | "align" | "arrow"> & { label?: string; openOnHover?: boolean };

const Actions = ({ label = "Actions", openOnHover, side, align = "start", arrow, children, ...root }: ActionsProps) => (
  <Menu {...root}>
    <MenuTrigger openOnHover={openOnHover} render={<Button variant="outline" />}>
      {label}
      <Chevron />
    </MenuTrigger>
    <MenuPopup side={side} align={align} arrow={arrow}>
      {children ?? (
        <>
          <MenuItem>Rename</MenuItem>
          <MenuItem>Duplicate</MenuItem>
          <MenuSeparator />
          <MenuItem tone="danger">Delete</MenuItem>
        </>
      )}
    </MenuPopup>
  </Menu>
);

export const Default = () => <Actions />;

export const WithGroups = () => (
  <Actions>
    <MenuGroup>
      <MenuGroupLabel>Project</MenuGroupLabel>
      <MenuItem>Rename</MenuItem>
      <MenuItem disabled>Move</MenuItem>
    </MenuGroup>
    <MenuSeparator />
    <MenuGroup>
      <MenuGroupLabel>Team</MenuGroupLabel>
      <MenuItem>Invite</MenuItem>
    </MenuGroup>
  </Actions>
);

export const CheckboxItems = () => (
  <Actions>
    <MenuCheckboxItem defaultChecked>Rulers</MenuCheckboxItem>
    <MenuCheckboxItem>Grid</MenuCheckboxItem>
  </Actions>
);

export const RadioItems = () => (
  <Actions>
    <MenuRadioGroup defaultValue="date">
      {["date", "name", "size"].map((name) => <MenuRadioItem key={name} value={name}>Sort by {name}</MenuRadioItem>)}
    </MenuRadioGroup>
  </Actions>
);

export const Submenu = () => (
  <Actions>
    <MenuItem>Open</MenuItem>
    <MenuSubmenu>
      <MenuSubmenuTrigger>Export</MenuSubmenuTrigger>
      <MenuSubmenuPopup>
        <MenuItem>PDF</MenuItem>
        <MenuItem>PNG</MenuItem>
      </MenuSubmenuPopup>
    </MenuSubmenu>
  </Actions>
);

export const Links = () => (
  <Actions>
    <MenuLinkItem href="#docs">Docs</MenuLinkItem>
    <MenuLinkItem href="#releases">Releases</MenuLinkItem>
  </Actions>
);

export const WithArrow = () => <Actions arrow align="center" />;

export const OpenOnHover = () => <Actions label="Hover" openOnHover />;

export const RightSide = () => <Actions label="Right" side="right" />;

export const TopSide = () => <Actions label="Top" side="top" />;

export const Disabled = () => <Actions disabled />;

const Chevron = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
    <path d="m4 6 4 4 4-4" />
  </svg>
);
