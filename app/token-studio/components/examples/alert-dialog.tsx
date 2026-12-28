"use client";
import { AlertDialog, AlertDialogActions, AlertDialogClose, AlertDialogConfirm, AlertDialogDescription, AlertDialogPopup, AlertDialogTitle, AlertDialogTrigger } from "../alert-dialog";
import { Button } from "../button";

export const Default = () => (
  <AlertDialog>
    <AlertDialogTrigger render={<Button variant="outline" />}>Delete project</AlertDialogTrigger>
    <AlertDialogPopup>
      <AlertDialogTitle>Delete this project?</AlertDialogTitle>
      <AlertDialogDescription>This removes its files for everyone. It cannot be undone.</AlertDialogDescription>
      <AlertDialogActions>
        <AlertDialogClose render={<Button variant="ghost" />}>Keep it</AlertDialogClose>
        <AlertDialogConfirm>Delete</AlertDialogConfirm>
      </AlertDialogActions>
    </AlertDialogPopup>
  </AlertDialog>
);

export const WithoutBackdrop = () => (
  <AlertDialog>
    <AlertDialogTrigger render={<Button variant="outline" />}>Sign out</AlertDialogTrigger>
    <AlertDialogPopup backdrop={false}>
      <AlertDialogTitle>Sign out now?</AlertDialogTitle>
      <AlertDialogDescription>You will need your password to return.</AlertDialogDescription>
      <AlertDialogActions>
        <AlertDialogClose render={<Button variant="ghost" />}>Stay</AlertDialogClose>
        <AlertDialogConfirm>Sign out</AlertDialogConfirm>
      </AlertDialogActions>
    </AlertDialogPopup>
  </AlertDialog>
);
