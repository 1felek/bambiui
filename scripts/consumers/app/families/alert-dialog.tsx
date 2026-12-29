"use client";
import { AlertDialog, AlertDialogActions, AlertDialogClose, AlertDialogConfirm, AlertDialogDescription, AlertDialogPopup, AlertDialogTitle, AlertDialogTrigger } from "../components/bui/alert-dialog";
import { Button } from "../components/bui/button";
import { Case, Given, note, Placed, pressed, root, useHeld } from "../kit";

export default function Page() {
  const [open, change] = useHeld(false);
  return (
    <>
      <Case name="Own"><AlertDialog onOpenChange={(open) => note("own", open)}><AlertDialogTrigger>Leave</AlertDialogTrigger><AlertDialogPopup ref={root} className="own" onPointerDown={pressed}><AlertDialogTitle>Leave <i>the team</i>?</AlertDialogTitle><AlertDialogClose>Stay</AlertDialogClose></AlertDialogPopup></AlertDialog></Case>
      <Given><AlertDialog defaultOpen><AlertDialogPopup><AlertDialogTitle>Welcome</AlertDialogTitle><AlertDialogClose>Thanks</AlertDialogClose></AlertDialogPopup></AlertDialog></Given>
      <Case name="Held"><AlertDialog open={open} onOpenChange={change}><AlertDialogTrigger>Reset</AlertDialogTrigger><AlertDialogPopup><AlertDialogTitle>Reset?</AlertDialogTitle><AlertDialogClose>No</AlertDialogClose></AlertDialogPopup></AlertDialog></Case>
      <Case name="Default">
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="soft" />}>Delete project</AlertDialogTrigger>
          <AlertDialogPopup><AlertDialogTitle>Really?</AlertDialogTitle><AlertDialogDescription>All files go.</AlertDialogDescription><AlertDialogActions><AlertDialogClose render={<Button variant="outline" />}>Keep it</AlertDialogClose><AlertDialogConfirm onClick={() => note("deleted")}>Delete</AlertDialogConfirm></AlertDialogActions></AlertDialogPopup>
        </AlertDialog>
      </Case>
      <Case name="Locked">
        <AlertDialog>
          <AlertDialogTrigger>Locked</AlertDialogTrigger>
          <AlertDialogPopup><AlertDialogTitle>Locked</AlertDialogTitle><AlertDialogClose>Back</AlertDialogClose><AlertDialogConfirm>Free</AlertDialogConfirm><AlertDialogConfirm disabled onClick={() => note("Disabled")}>Off</AlertDialogConfirm><AlertDialogConfirm data-readonly="">Fixed</AlertDialogConfirm></AlertDialogPopup>
        </AlertDialog>
      </Case>
      <Placed>{(container) => <AlertDialog><AlertDialogTrigger render={<Button />}>Ask</AlertDialogTrigger><AlertDialogPopup portal={{ container }}><AlertDialogTitle>Here?</AlertDialogTitle><AlertDialogClose>Yes</AlertDialogClose></AlertDialogPopup></AlertDialog>}</Placed>
    </>
  );
}
