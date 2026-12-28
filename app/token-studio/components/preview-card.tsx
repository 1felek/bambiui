"use client";
import * as React from "react";
import { PreviewCard as Base } from "@base-ui/react/preview-card";
import { cx } from "./cx";

export const PreviewCard = Base.Root;
export const createPreviewCardHandle = Base.createHandle;

export type PreviewCardTriggerProps<Payload = unknown> = Base.Trigger.Props<Payload>;
/** A link. Touch and screen reader users may never see the card, so the page behind the link has to say the same. */
export const PreviewCardTrigger = React.forwardRef<HTMLAnchorElement, PreviewCardTriggerProps>(function PreviewCardTrigger({ className, ...props }, ref) {
  return <Base.Trigger ref={ref} className={cx("bui-preview-card-trigger", className)} {...props} />;
}) as typeof Base.Trigger;

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type PreviewCardPopupProps = Base.Popup.Props & Position & {
  /** An arrow that points at the trigger. */
  arrow?: boolean | undefined;
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The card, with its portal and positioner. */
export const PreviewCardPopup = React.forwardRef<HTMLDivElement, PreviewCardPopupProps>(function PreviewCardPopup(
  { className, children, side, align, arrow = false, sideOffset = arrow ? 12 : 8, alignOffset, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-preview-card-popup", className)} {...props}>
          {arrow && <Base.Arrow className="bui-preview-card-arrow" />}
          {children}
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
});

export type PreviewCardTitleProps = React.ComponentPropsWithoutRef<"strong">;
export const PreviewCardTitle = React.forwardRef<HTMLElement, PreviewCardTitleProps>(function PreviewCardTitle({ className, ...props }, ref) {
  return <strong ref={ref} className={cx("bui-preview-card-title", className)} {...props} />;
});

export type PreviewCardDescriptionProps = React.ComponentPropsWithoutRef<"span">;
export const PreviewCardDescription = React.forwardRef<HTMLSpanElement, PreviewCardDescriptionProps>(function PreviewCardDescription({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-preview-card-description", className)} {...props} />;
});
