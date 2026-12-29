"use client";
import { ContextMenu, ContextMenuArea, ContextMenuCheckboxItem, ContextMenuItem, ContextMenuPopup, ContextMenuRadioGroup, ContextMenuRadioItem, ContextMenuTrigger } from "../components/bui/context-menu";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../components/bui/menu";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false), [grid, changeGrid] = useHeld(false, "grid"), [sort, changeSort] = useHeld("name", "sort");
  return (
    <>
      <Case name="Own"><ContextMenu onOpenChange={(open) => note("own", open)}><ContextMenuArea className="wide">A photo of the hills</ContextMenuArea><ContextMenuPopup ref={root} className="own" onPointerDown={pressed}><ContextMenuItem>Open <small>O</small></ContextMenuItem></ContextMenuPopup></ContextMenu></Case>
      <Given><ContextMenu defaultOpen><ContextMenuArea>Photo</ContextMenuArea><ContextMenuPopup><ContextMenuItem>Open</ContextMenuItem></ContextMenuPopup></ContextMenu></Given>
      <Case name="Held"><ContextMenu open={open} onOpenChange={change}><ContextMenuTrigger>Text to press</ContextMenuTrigger><ContextMenuPopup><ContextMenuItem>Copy</ContextMenuItem></ContextMenuPopup></ContextMenu></Case>
      <Case name="Items">
        <ContextMenu>
          <ContextMenuArea>A map</ContextMenuArea>
          <ContextMenuPopup>
            <ContextMenuCheckboxItem checked={grid} onCheckedChange={changeGrid}>Lines</ContextMenuCheckboxItem>
            <ContextMenuRadioGroup value={sort} onValueChange={changeSort}><ContextMenuRadioItem value="name">By name</ContextMenuRadioItem><ContextMenuRadioItem value="date">By date</ContextMenuRadioItem></ContextMenuRadioGroup>
          </ContextMenuPopup>
        </ContextMenu>
      </Case>
      <Case name="Default">
        <ContextMenu><ContextMenuArea>Files</ContextMenuArea><ContextMenuPopup><ContextMenuItem>Copy</ContextMenuItem><ContextMenuItem>Paste</ContextMenuItem></ContextMenuPopup></ContextMenu>
        <Menu><MenuTrigger>Actions</MenuTrigger><MenuPopup><MenuItem>Copy</MenuItem><MenuItem>Paste</MenuItem></MenuPopup></Menu>
      </Case>
      <Case name="Disabled"><ContextMenu disabled onOpenChange={(open) => note("Disabled", open)}><ContextMenuArea>Locked files</ContextMenuArea><ContextMenuPopup><ContextMenuItem>Copy</ContextMenuItem></ContextMenuPopup></ContextMenu></Case>
      <Placed>{(container) => <ContextMenu><ContextMenuArea>Here</ContextMenuArea><ContextMenuPopup side="right" sideOffset={14} portal={{ container }}><ContextMenuItem>Zoom</ContextMenuItem></ContextMenuPopup></ContextMenu>}</Placed>
    </>
  );
}
