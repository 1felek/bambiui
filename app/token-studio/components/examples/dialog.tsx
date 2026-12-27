"use client";
import type * as React from "react";
import { Button } from "../button";
import { Dialog, DialogActions, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTrigger } from "../dialog";

type SaveDialogProps = Omit<React.ComponentProps<typeof Dialog>, "children"> & { label: string; children?: React.ReactNode };

function SaveDialog({ label, children, ...root }: SaveDialogProps) {
  return (
    <Dialog {...root}>
      <DialogTrigger render={<Button variant="soft" />}>{label}</DialogTrigger>
      <DialogPopup backdrop={root.modal === false ? false : undefined}>
        <DialogTitle>Save your changes?</DialogTitle>
        <DialogDescription>Your latest edits are lost if you close without saving.</DialogDescription>
        {children}
        <DialogActions>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <DialogClose render={<Button />}>Save</DialogClose>
        </DialogActions>
      </DialogPopup>
    </Dialog>
  );
}

export const Default = () => <SaveDialog label="Open dialog" />;

export const NonModal = () => <SaveDialog label="Open non-modal" modal={false} />;

export const StaysOpenOnOutsideClick = () => <SaveDialog label="Open persistent" disablePointerDismissal />;

export const LongContent = () => (
  <SaveDialog label="Open long dialog">
    {Array.from({ length: 24 }, (_, index) => <p key={index} className="bui-dialog-description">Change {index + 1} is waiting to be saved.</p>)}
  </SaveDialog>
);

export const Nested = () => (
  <SaveDialog label="Open first dialog">
    <DialogActions><SaveDialog label="Open second dialog" /></DialogActions>
  </SaveDialog>
);
