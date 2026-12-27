"use client";
import * as React from "react";
import { Tooltip as Base } from "@base-ui/react/tooltip";
import { cx } from "./cx";

/** Put one around the app: its tooltips share a delay, and the next one opens at once. */
export const TooltipProvider = Base.Provider;
export const Tooltip = Base.Root;
/** Screen readers do not get the tooltip, so a trigger with only an icon needs an `aria-label` as well. */
export const TooltipTrigger = Base.Trigger;
export const createTooltipHandle = Base.createHandle;

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type TooltipPopupProps = Base.Popup.Props & Position & {
  /** An arrow that points at the trigger. */
  arrow?: boolean | undefined;
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The hint, with its portal and positioner. */
export const TooltipPopup = React.forwardRef<HTMLDivElement, TooltipPopupProps>(function TooltipPopup(
  { className, children, side, align, arrow = false, sideOffset = arrow ? 10 : 8, alignOffset, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-tooltip-popup", className)} {...props}>
          {arrow && <Base.Arrow className="bui-tooltip-arrow" />}
          {children}
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
});
