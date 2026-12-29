"use client";
import { Button } from "../components/bui/button";
import { Dialog, DialogActions, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTrigger } from "../components/bui/dialog";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><Dialog onOpenChange={(open) => note("own", open)}><DialogTrigger>Rename</DialogTrigger><DialogPopup ref={root} className="own" onPointerDown={pressed}><DialogTitle>New <i>name</i></DialogTitle><DialogClose>Keep the old</DialogClose></DialogPopup></Dialog></Case>
      <Given><Dialog defaultOpen><DialogPopup><DialogTitle>Welcome</DialogTitle></DialogPopup></Dialog></Given>
      <Case name="Held"><Dialog open={open} onOpenChange={change}><DialogTrigger>Share</DialogTrigger><DialogPopup><DialogTitle>Share</DialogTitle></DialogPopup></Dialog></Case>
      <Case name="Default">
        <Dialog>
          <DialogTrigger render={<Button />}>Open dialog</DialogTrigger>
          <DialogPopup><DialogTitle>Leave the page?</DialogTitle><DialogDescription>Two edits are open.</DialogDescription><DialogActions><DialogClose>Cancel</DialogClose><DialogClose render={<Button variant="soft" />} onClick={() => note("saved")}>Save</DialogClose></DialogActions></DialogPopup>
        </Dialog>
      </Case>
      <Placed>{(container) => <Dialog><DialogTrigger render={<Button />}>Ask</DialogTrigger><DialogPopup portal={{ container }}><DialogTitle>Here?</DialogTitle></DialogPopup></Dialog>}</Placed>
    </>
  );
}
