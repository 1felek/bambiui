"use client";
import * as React from "react";
import { Dialog as Base } from "@base-ui/react/dialog";
import { cx } from "./cx";

export const Dialog = Base.Root;
export const DialogTrigger = Base.Trigger;
export const DialogClose = Base.Close;
export const createDialogHandle = Base.createHandle;

export type DialogPopupProps = Base.Popup.Props & {
  /** Props of the backdrop, or `false` for none, as in a dialog with `modal={false}`. */
  backdrop?: Base.Backdrop.Props | false | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The dialog itself, with its portal and backdrop. */
export const DialogPopup = React.forwardRef<HTMLDivElement, DialogPopupProps>(function DialogPopup({ className, backdrop, portal, ...props }, ref) {
  return (
    <Base.Portal {...portal}>
      {backdrop !== false && <Base.Backdrop {...backdrop} className={cx("bui-dialog-backdrop", backdrop?.className)} />}
      <Base.Popup ref={ref} className={cx("bui-dialog-popup", className)} {...props} />
    </Base.Portal>
  );
});

export type DialogTitleProps = Base.Title.Props;
export const DialogTitle = React.forwardRef<HTMLHeadingElement, DialogTitleProps>(function DialogTitle({ className, ...props }, ref) {
  return <Base.Title ref={ref} className={cx("bui-dialog-title", className)} {...props} />;
});

export type DialogDescriptionProps = Base.Description.Props;
export const DialogDescription = React.forwardRef<HTMLParagraphElement, DialogDescriptionProps>(function DialogDescription({ className, ...props }, ref) {
  return <Base.Description ref={ref} className={cx("bui-dialog-description", className)} {...props} />;
});

export type DialogActionsProps = React.ComponentPropsWithoutRef<"div">;
/** The row of buttons at the end. */
export const DialogActions = React.forwardRef<HTMLDivElement, DialogActionsProps>(function DialogActions({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-dialog-actions", className)} {...props} />;
});
