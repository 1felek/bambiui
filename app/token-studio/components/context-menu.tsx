"use client";
import * as React from "react";
import { ContextMenu as Base } from "@base-ui/react/context-menu";
import { cx } from "./cx";

export {
  MenuCheckboxItem as ContextMenuCheckboxItem, MenuGroup as ContextMenuGroup, MenuGroupLabel as ContextMenuGroupLabel, MenuItem as ContextMenuItem, MenuLinkItem as ContextMenuLinkItem,
  MenuRadioGroup as ContextMenuRadioGroup, MenuRadioItem as ContextMenuRadioItem, MenuSeparator as ContextMenuSeparator,
  MenuSubmenu as ContextMenuSubmenu, MenuSubmenuPopup as ContextMenuSubmenuPopup, MenuSubmenuTrigger as ContextMenuSubmenuTrigger,
} from "./menu";

export const ContextMenu = Base.Root;
/** Any content that is right clicked or pressed long. The keyboard cannot reach it, so offer the same actions elsewhere too, for example in a Menu. */
export const ContextMenuTrigger = Base.Trigger;

export type ContextMenuAreaProps = Base.Trigger.Props;
/** A `ContextMenuTrigger` that looks like an empty area. */
export const ContextMenuArea = React.forwardRef<HTMLDivElement, ContextMenuAreaProps>(function ContextMenuArea({ className, ...props }, ref) {
  return <Base.Trigger ref={ref} className={cx("bui-context-menu-area", className)} {...props} />;
});

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type ContextMenuPopupProps = Base.Popup.Props & Position & {
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};
/** The menu itself, with its portal and positioner. It opens at the pointer. */
export const ContextMenuPopup = React.forwardRef<HTMLDivElement, ContextMenuPopupProps>(function ContextMenuPopup(
  { className, side, align, sideOffset, alignOffset, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-menu-popup", className)} {...props} />
      </Base.Positioner>
    </Base.Portal>
  );
});
