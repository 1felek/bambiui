"use client";
import { Menubar, MenubarItem, MenubarMenu, MenubarPopup, MenubarTrigger, type MenubarProps } from "../menubar";

const menus = [
  { label: "File", items: ["New", "Open", "Export"] },
  { label: "Edit", items: ["Undo", "Redo", "Find"] },
  { label: "View", items: ["Zoom in", "Zoom out"] },
];

const Editor = (props: MenubarProps) => (
  <Menubar aria-label="Editor" {...props}>
    {menus.map((menu) => (
      <MenubarMenu key={menu.label}>
        <MenubarTrigger>{menu.label}</MenubarTrigger>
        <MenubarPopup align="start">
          {menu.items.map((item) => <MenubarItem key={item}>{item}</MenubarItem>)}
        </MenubarPopup>
      </MenubarMenu>
    ))}
  </Menubar>
);

export const Default = () => <Editor />;

export const Vertical = () => <Editor orientation="vertical" />;

export const NonModal = () => <Editor modal={false} />;

export const Disabled = () => <Editor disabled />;
