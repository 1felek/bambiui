"use client";
import * as React from "react";
import { Drawer as Base } from "@base-ui/react/drawer";
import { cx } from "./cx";

const Side = React.createContext<Base.Root.Props["swipeDirection"]>(undefined);

export type DrawerProps<Payload = unknown> = Base.Root.Props<Payload>;
/** `swipeDirection` is also the edge it comes from: the bottom, unless it says another. */
export const Drawer = function Drawer({ swipeDirection = "down", ...props }: DrawerProps) {
  return <Side.Provider value={swipeDirection}><Base.Root swipeDirection={swipeDirection} {...props} /></Side.Provider>;
} as typeof Base.Root;

export const DrawerTrigger = Base.Trigger;
export const DrawerClose = Base.Close;
export const createDrawerHandle = Base.createHandle;

export type DrawerPopupProps = Base.Popup.Props & {
  /** Props of the backdrop, or `false` for none, as in a drawer with `modal={false}`. */
  backdrop?: Base.Backdrop.Props | false | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
  /** Props of the viewport, the box that holds the drawer at its edge. */
  viewport?: Base.Viewport.Props | undefined;
};

/** The drawer itself, with its portal, backdrop and viewport. */
export const DrawerPopup = React.forwardRef<HTMLDivElement, DrawerPopupProps>(function DrawerPopup({ className, children, backdrop, portal, viewport, ...props }, ref) {
  return (
    <Base.Portal {...portal}>
      {backdrop !== false && <Base.Backdrop {...backdrop} className={cx("bui-drawer-backdrop", backdrop?.className)} />}
      <Base.Viewport data-side={React.useContext(Side)} {...viewport} className={cx("bui-drawer-viewport", viewport?.className)}>
        <Base.Popup ref={ref} className={cx("bui-drawer-popup", className)} {...props}>
          <Base.Content className="bui-drawer-content">{children}</Base.Content>
        </Base.Popup>
      </Base.Viewport>
    </Base.Portal>
  );
});

export type DrawerTitleProps = Base.Title.Props;
export const DrawerTitle = React.forwardRef<HTMLHeadingElement, DrawerTitleProps>(function DrawerTitle({ className, ...props }, ref) {
  return <Base.Title ref={ref} className={cx("bui-drawer-title", className)} {...props} />;
});

export type DrawerDescriptionProps = Base.Description.Props;
export const DrawerDescription = React.forwardRef<HTMLParagraphElement, DrawerDescriptionProps>(function DrawerDescription({ className, ...props }, ref) {
  return <Base.Description ref={ref} className={cx("bui-drawer-description", className)} {...props} />;
});

export type DrawerActionsProps = React.ComponentPropsWithoutRef<"div">;
/** The row of buttons at the end. Have one that closes the drawer: not everyone can swipe. */
export const DrawerActions = React.forwardRef<HTMLDivElement, DrawerActionsProps>(function DrawerActions({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-drawer-actions", className)} {...props} />;
});
