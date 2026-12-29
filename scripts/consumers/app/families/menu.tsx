"use client";
import { Button } from "../components/bui/button";
import { Menu, MenuCheckboxItem, MenuItem, MenuPopup, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSubmenu, MenuSubmenuPopup, MenuSubmenuTrigger, MenuTrigger } from "../components/bui/menu";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false), [grid, changeGrid] = useHeld(false, "grid"), [sort, changeSort] = useHeld("name", "sort");
  return (
    <>
      <Case name="Own">
        <Menu onOpenChange={(open) => note("own", open)}>
          <MenuTrigger>File</MenuTrigger>
          <MenuPopup ref={root} className="own" onPointerDown={pressed}><MenuItem onClick={() => note("print")}>Print <small>P</small></MenuItem><MenuSubmenu><MenuSubmenuTrigger>Move to</MenuSubmenuTrigger><MenuSubmenuPopup><MenuItem>Archive</MenuItem></MenuSubmenuPopup></MenuSubmenu></MenuPopup>
        </Menu>
      </Case>
      <Given><Menu defaultOpen><MenuTrigger>File</MenuTrigger><MenuPopup><MenuItem>Print</MenuItem></MenuPopup></Menu></Given>
      <Case name="Held"><Menu open={open} onOpenChange={change}><MenuTrigger>Edit</MenuTrigger><MenuPopup><MenuItem>Undo</MenuItem></MenuPopup></Menu></Case>
      <Case name="Items">
        <Menu>
          <MenuTrigger>View</MenuTrigger>
          <MenuPopup>
            <MenuCheckboxItem checked={grid} onCheckedChange={changeGrid}>Lines</MenuCheckboxItem>
            <MenuRadioGroup value={sort} onValueChange={changeSort}><MenuRadioItem value="name">By name</MenuRadioItem><MenuRadioItem value="date">By date</MenuRadioItem></MenuRadioGroup>
          </MenuPopup>
        </Menu>
      </Case>
      <Case name="Default"><Menu><MenuTrigger render={<Button variant="soft" />}>Actions</MenuTrigger><MenuPopup align="start"><MenuItem>Rename</MenuItem><MenuItem>Duplicate</MenuItem><MenuSeparator /><MenuItem tone="danger">Delete</MenuItem></MenuPopup></Menu></Case>
      <Case name="CheckboxItems"><Menu><MenuTrigger>Actions</MenuTrigger><MenuPopup><MenuCheckboxItem defaultChecked>Rulers</MenuCheckboxItem><MenuCheckboxItem onCheckedChange={(on) => note("grid item", on)}>Grid</MenuCheckboxItem><MenuRadioGroup defaultValue="date"><MenuRadioItem value="name">By name</MenuRadioItem><MenuRadioItem value="date">By date</MenuRadioItem></MenuRadioGroup></MenuPopup></Menu></Case>
      <Case name="Locked"><Menu><MenuTrigger>Locked</MenuTrigger><MenuPopup><MenuItem>First</MenuItem><MenuItem>Free</MenuItem><MenuItem disabled onClick={() => note("Disabled")}>Off</MenuItem><MenuItem data-readonly="">Fixed</MenuItem></MenuPopup></Menu></Case>
      <Placed>{(container) => <Menu><MenuTrigger render={<Button />}>Move</MenuTrigger><MenuPopup side="right" sideOffset={14} portal={{ container }}><MenuItem>Up</MenuItem></MenuPopup></Menu>}</Placed>
    </>
  );
}
