"use client";
import { Button } from "../components/bui/button";
import { Drawer, DrawerActions, DrawerClose, DrawerPopup, DrawerTitle, DrawerTrigger } from "../components/bui/drawer";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><Drawer swipeDirection="left" onOpenChange={(open) => note("own", open)}><DrawerTrigger>Pages</DrawerTrigger><DrawerPopup ref={root} className="own" onPointerDown={pressed}><DrawerTitle>All <i>pages</i></DrawerTitle></DrawerPopup></Drawer></Case>
      <Given><Drawer defaultOpen><DrawerPopup><DrawerTitle>Welcome</DrawerTitle></DrawerPopup></Drawer></Given>
      <Case name="Held"><Drawer open={open} onOpenChange={change}><DrawerTrigger>Cart</DrawerTrigger><DrawerPopup><DrawerTitle>Cart</DrawerTitle></DrawerPopup></Drawer></Case>
      <Case name="Default"><Drawer swipeDirection="right"><DrawerTrigger render={<Button />}>From the right</DrawerTrigger><DrawerPopup><DrawerTitle>Sort</DrawerTitle><DrawerActions><DrawerClose render={<Button variant="soft" />}>Done</DrawerClose></DrawerActions></DrawerPopup></Drawer></Case>
      <Placed>{(container) => <Drawer swipeDirection="right"><DrawerTrigger render={<Button />}>Ask</DrawerTrigger><DrawerPopup portal={{ container }}><DrawerTitle>Here</DrawerTitle></DrawerPopup></Drawer>}</Placed>
    </>
  );
}
