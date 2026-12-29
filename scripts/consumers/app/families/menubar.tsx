"use client";
import { Menubar, MenubarCheckboxItem, MenubarItem, MenubarMenu, MenubarPopup, MenubarRadioGroup, MenubarRadioItem, MenubarTrigger } from "../components/bui/menubar";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

const menus = { File: ["New", "Export"], Edit: ["Undo", "Redo"], View: ["Zoom in", "Zoom out"] };
const Editor = ({ vertical }: { vertical?: boolean }) => (
  <Menubar aria-label="Editor" orientation={vertical ? "vertical" : "horizontal"}>
    {Object.entries(menus).map(([name, items]) => <MenubarMenu key={name}><MenubarTrigger>{name}</MenubarTrigger><MenubarPopup>{items.map((item) => <MenubarItem key={item} onClick={() => note("item", item)}>{item}</MenubarItem>)}</MenubarPopup></MenubarMenu>)}
  </Menubar>
);

export default function Page() {
  const [open, change] = useHeld(false), [grid, changeGrid] = useHeld(false, "grid"), [sort, changeSort] = useHeld("name", "sort");
  return (
    <>
      <Case name="Own"><Menubar ref={root} className="own" onPointerDown={pressed} aria-label="Player"><MenubarMenu onOpenChange={(open) => note("own", open)}><MenubarTrigger>Play</MenubarTrigger><MenubarPopup><MenubarItem>Faster</MenubarItem></MenubarPopup></MenubarMenu></Menubar></Case>
      <Given><Menubar aria-label="Player"><MenubarMenu defaultOpen><MenubarTrigger>Play</MenubarTrigger><MenubarPopup><MenubarItem>Faster</MenubarItem></MenubarPopup></MenubarMenu></Menubar></Given>
      <Case name="Held"><Menubar aria-label="Player"><MenubarMenu open={open} onOpenChange={change}><MenubarTrigger>Stop</MenubarTrigger><MenubarPopup><MenubarItem>Now</MenubarItem></MenubarPopup></MenubarMenu></Menubar></Case>
      <Case name="Items">
        <Menubar aria-label="Look">
          <MenubarMenu>
            <MenubarTrigger>Look</MenubarTrigger>
            <MenubarPopup>
              <MenubarCheckboxItem checked={grid} onCheckedChange={changeGrid}>Lines</MenubarCheckboxItem>
              <MenubarRadioGroup value={sort} onValueChange={changeSort}><MenubarRadioItem value="name">By name</MenubarRadioItem><MenubarRadioItem value="date">By date</MenubarRadioItem></MenubarRadioGroup>
            </MenubarPopup>
          </MenubarMenu>
        </Menubar>
      </Case>
      <Case name="Default"><Editor /></Case>
      <Case name="Vertical"><Editor vertical /></Case>
      <Case name="Disabled"><Menubar aria-label="Player"><MenubarMenu disabled onOpenChange={(open) => note("Disabled", open)}><MenubarTrigger>Play</MenubarTrigger><MenubarPopup><MenubarItem>Faster</MenubarItem></MenubarPopup></MenubarMenu></Menubar></Case>
      <Case name="ReadOnly"><Menubar aria-label="Player"><MenubarMenu><MenubarTrigger data-readonly="">Play</MenubarTrigger><MenubarPopup><MenubarItem>Faster</MenubarItem></MenubarPopup></MenubarMenu></Menubar></Case>
      <Placed>{(container) => <Menubar aria-label="Place"><MenubarMenu><MenubarTrigger>Go</MenubarTrigger><MenubarPopup side="right" sideOffset={14} portal={{ container }}><MenubarItem>North</MenubarItem></MenubarPopup></MenubarMenu></Menubar>}</Placed>
    </>
  );
}
