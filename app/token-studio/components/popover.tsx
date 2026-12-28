"use client";
import * as React from "react";
import { Popover as Base } from "@base-ui/react/popover";
import { cx } from "./cx";

export const Popover = Base.Root;
export const PopoverTrigger = Base.Trigger;
export const createPopoverHandle = Base.createHandle;

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type PopoverPopupProps = Base.Popup.Props & Position & {
  /** An arrow that points at the trigger. */
  arrow?: boolean | undefined;
  /** Props of a backdrop, `{}` for a plain one. There is none without it. */
  backdrop?: Base.Backdrop.Props | undefined;
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The popover itself, with its portal and positioner. */
export const PopoverPopup = React.forwardRef<HTMLDivElement, PopoverPopupProps>(function PopoverPopup(
  { className, children, side, align, arrow = false, sideOffset = arrow ? 12 : 8, alignOffset, backdrop, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      {backdrop && <Base.Backdrop {...backdrop} className={cx("bui-popover-backdrop", backdrop.className)} />}
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-popover-popup", className)} {...props}>
          {arrow && <Base.Arrow className="bui-popover-arrow" />}
          {children}
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
});

export type PopoverTitleProps = Base.Title.Props;
export const PopoverTitle = React.forwardRef<HTMLHeadingElement, PopoverTitleProps>(function PopoverTitle({ className, ...props }, ref) {
  return <Base.Title ref={ref} className={cx("bui-popover-title", className)} {...props} />;
});

export type PopoverDescriptionProps = Base.Description.Props;
export const PopoverDescription = React.forwardRef<HTMLParagraphElement, PopoverDescriptionProps>(function PopoverDescription({ className, ...props }, ref) {
  return <Base.Description ref={ref} className={cx("bui-popover-description", className)} {...props} />;
});

export type PopoverCloseProps = Base.Close.Props;
/** At the end of the popover. Its look is that of the button given with `render`. */
export const PopoverClose = React.forwardRef<HTMLButtonElement, PopoverCloseProps>(function PopoverClose({ className, ...props }, ref) {
  return <Base.Close ref={ref} className={cx("bui-popover-close", className)} {...props} />;
});
