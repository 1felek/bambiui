"use client";
import * as React from "react";
import { AlertDialog as Base } from "@base-ui/react/alert-dialog";
import { Button } from "./button";
import { cx } from "./cx";

export const AlertDialog = Base.Root;
export const AlertDialogTrigger = Base.Trigger;
export const AlertDialogClose = Base.Close;
export const createAlertDialogHandle = Base.createHandle;

export type AlertDialogPopupProps = Base.Popup.Props & {
  /** Props of the backdrop, or `false` for none. */
  backdrop?: Base.Backdrop.Props | false | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The dialog itself, with its portal and backdrop. A click outside does not close it. */
export const AlertDialogPopup = React.forwardRef<HTMLDivElement, AlertDialogPopupProps>(function AlertDialogPopup({ className, backdrop, portal, ...props }, ref) {
  return (
    <Base.Portal {...portal}>
      {backdrop !== false && <Base.Backdrop {...backdrop} className={cx("bui-alert-dialog-backdrop", backdrop?.className)} />}
      <Base.Popup ref={ref} className={cx("bui-alert-dialog-popup", className)} {...props} />
    </Base.Portal>
  );
});

export type AlertDialogTitleProps = Base.Title.Props;
export const AlertDialogTitle = React.forwardRef<HTMLHeadingElement, AlertDialogTitleProps>(function AlertDialogTitle({ className, ...props }, ref) {
  return <Base.Title ref={ref} className={cx("bui-alert-dialog-title", className)} {...props} />;
});

export type AlertDialogDescriptionProps = Base.Description.Props;
export const AlertDialogDescription = React.forwardRef<HTMLParagraphElement, AlertDialogDescriptionProps>(function AlertDialogDescription({ className, ...props }, ref) {
  return <Base.Description ref={ref} className={cx("bui-alert-dialog-description", className)} {...props} />;
});

export type AlertDialogActionsProps = React.ComponentPropsWithoutRef<"div">;
/** The row of buttons at the end. */
export const AlertDialogActions = React.forwardRef<HTMLDivElement, AlertDialogActionsProps>(function AlertDialogActions({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-alert-dialog-actions", className)} {...props} />;
});

export type AlertDialogConfirmProps = Base.Close.Props;
/** The red button. It closes the dialog at once; for a request that can fail, call `event.preventBaseUIHandler()` in `onClick` and close it when the request has succeeded. */
export const AlertDialogConfirm = React.forwardRef<HTMLButtonElement, AlertDialogConfirmProps>(function AlertDialogConfirm({ className, render, nativeButton, ...props }, ref) {
  return <Base.Close ref={ref} className={cx("bui-alert-dialog-confirm", className)} nativeButton={nativeButton} {...props} render={<Button render={render} nativeButton={nativeButton} />} />;
});
