"use client";
import { AlertDialog } from "@base-ui/react/alert-dialog";

export function Default() {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger className="bui-button" data-variant="outline">Delete project</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="bui-alert-dialog-backdrop" />
        <AlertDialog.Popup className="bui-alert-dialog-popup">
          <AlertDialog.Title className="bui-alert-dialog-title">Delete this project?</AlertDialog.Title>
          <AlertDialog.Description className="bui-alert-dialog-description">
            This removes its files for everyone. It cannot be undone.
          </AlertDialog.Description>
          <div className="bui-alert-dialog-actions">
            <AlertDialog.Close className="bui-button" data-variant="ghost">Keep it</AlertDialog.Close>
            <AlertDialog.Close className="bui-button bui-alert-dialog-confirm">Delete</AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export const WithoutBackdrop = () => (
  <AlertDialog.Root>
    <AlertDialog.Trigger className="bui-button" data-variant="outline">Sign out</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Popup className="bui-alert-dialog-popup">
        <AlertDialog.Title className="bui-alert-dialog-title">Sign out now?</AlertDialog.Title>
        <AlertDialog.Description className="bui-alert-dialog-description">You will need your password to return.</AlertDialog.Description>
        <div className="bui-alert-dialog-actions">
          <AlertDialog.Close className="bui-button" data-variant="ghost">Stay</AlertDialog.Close>
          <AlertDialog.Close className="bui-button bui-alert-dialog-confirm">Sign out</AlertDialog.Close>
        </div>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
);
