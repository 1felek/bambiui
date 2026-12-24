"use client";
import type * as React from "react";
import { Dialog } from "@base-ui/react/dialog";

type ShellProps = Omit<Dialog.Root.Props, "children"> & { label: string; children?: React.ReactNode };

function Shell({ label, children, ...root }: ShellProps) {
  return (
    <Dialog.Root {...root}>
      <Dialog.Trigger className="bui-button" data-variant="soft">{label}</Dialog.Trigger>
      <Dialog.Portal>
        {root.modal !== false && <Dialog.Backdrop className="bui-dialog-backdrop" />}
        <Dialog.Popup className="bui-dialog-popup">
          <Dialog.Title className="bui-dialog-title">Save your changes?</Dialog.Title>
          <Dialog.Description className="bui-dialog-description">
            Your latest edits are lost if you close without saving.
          </Dialog.Description>
          {children}
          <div className="bui-dialog-actions">
            <Dialog.Close className="bui-button" data-variant="ghost">Cancel</Dialog.Close>
            <Dialog.Close className="bui-button">Save</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const Default = () => <Shell label="Open dialog" />;

export const NonModal = () => <Shell label="Open non-modal" modal={false} />;

export const StaysOpenOnOutsideClick = () => <Shell label="Open persistent" disablePointerDismissal />;

export const LongContent = () => (
  <Shell label="Open long dialog">
    {Array.from({ length: 24 }, (_, index) => (
      <p key={index} className="bui-dialog-description">Change {index + 1} is waiting to be saved.</p>
    ))}
  </Shell>
);

export const Nested = () => (
  <Shell label="Open first dialog">
    <div className="bui-dialog-actions">
      <Shell label="Open second dialog" />
    </div>
  </Shell>
);
