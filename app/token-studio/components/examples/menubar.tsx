"use client";
import { Menu } from "@base-ui/react/menu";
import { Menubar } from "@base-ui/react/menubar";

const menus = [
  { label: "File", items: ["New", "Open", "Export"] },
  { label: "Edit", items: ["Undo", "Redo", "Find"] },
  { label: "View", items: ["Zoom in", "Zoom out"] },
];

function Editor(props: Menubar.Props) {
  return (
    <Menubar className="bui-menubar" aria-label="Editor" {...props}>
      {menus.map((menu) => (
        <Menu.Root key={menu.label}>
          <Menu.Trigger className="bui-menubar-trigger">{menu.label}</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner className="bui-positioner" sideOffset={6} align="start">
              <Menu.Popup className="bui-menu-popup">
                {menu.items.map((item) => (
                  <Menu.Item key={item} className="bui-menu-item">{item}</Menu.Item>
                ))}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      ))}
    </Menubar>
  );
}

export const Default = () => <Editor />;

export const Vertical = () => <Editor orientation="vertical" />;

export const NonModal = () => <Editor modal={false} />;

export const Disabled = () => <Editor disabled />;
