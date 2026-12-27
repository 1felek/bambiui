"use client";
import * as React from "react";
import { Menu as Base } from "@base-ui/react/menu";
import { cx } from "./cx";

export const Menu = Base.Root;
export const MenuTrigger = Base.Trigger;
export const MenuGroup = Base.Group;
export const MenuRadioGroup = Base.RadioGroup;
export const MenuSubmenu = Base.SubmenuRoot;
export const createMenuHandle = Base.createHandle;

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type MenuPopupProps = Base.Popup.Props & Position & {
  /** An arrow that points at the trigger. */
  arrow?: boolean | undefined;
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The menu itself, with its portal and positioner. */
export const MenuPopup = React.forwardRef<HTMLDivElement, MenuPopupProps>(function MenuPopup(
  { className, children, side, align, arrow = false, sideOffset = arrow ? 10 : 6, alignOffset, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-menu-popup", className)} {...props}>
          {arrow && <Base.Arrow className="bui-menu-arrow" />}
          {children}
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
});

export type MenuSubmenuPopupProps = MenuPopupProps;
/** The menu of a `MenuSubmenu`, closer to its trigger. */
export const MenuSubmenuPopup = React.forwardRef<HTMLDivElement, MenuSubmenuPopupProps>(function MenuSubmenuPopup({ arrow = false, sideOffset = arrow ? 10 : 2, ...props }, ref) {
  return <MenuPopup ref={ref} arrow={arrow} sideOffset={sideOffset} {...props} />;
});

export type MenuItemProps = Base.Item.Props & {
  /** For what cannot be undone. The color says it to some people only, so the text has to as well. */
  tone?: "danger" | undefined;
};
export const MenuItem = React.forwardRef<HTMLElement, MenuItemProps>(function MenuItem({ className, tone, ...props }, ref) {
  return <Base.Item ref={ref} className={cx("bui-menu-item", className)} data-tone={tone} {...props} />;
});

export type MenuLinkItemProps = Base.LinkItem.Props & {
  tone?: "danger" | undefined;
};
export const MenuLinkItem = React.forwardRef<Element, MenuLinkItemProps>(function MenuLinkItem({ className, tone, ...props }, ref) {
  return <Base.LinkItem ref={ref} className={cx("bui-menu-item", className)} data-tone={tone} {...props} />;
});

export type MenuCheckboxItemProps = Base.CheckboxItem.Props & {
  /** In place of the check mark. */
  indicator?: React.ReactNode;
};
export const MenuCheckboxItem = React.forwardRef<HTMLElement, MenuCheckboxItemProps>(function MenuCheckboxItem({ className, children, indicator = <Check />, ...props }, ref) {
  return (
    <Base.CheckboxItem ref={ref} className={cx("bui-menu-item", className)} {...props}>
      {children}
      <Base.CheckboxItemIndicator className="bui-menu-item-indicator">{indicator}</Base.CheckboxItemIndicator>
    </Base.CheckboxItem>
  );
});

export type MenuRadioItemProps = Base.RadioItem.Props & {
  /** In place of the check mark. */
  indicator?: React.ReactNode;
};
export const MenuRadioItem = React.forwardRef<HTMLElement, MenuRadioItemProps>(function MenuRadioItem({ className, children, indicator = <Check />, ...props }, ref) {
  return (
    <Base.RadioItem ref={ref} className={cx("bui-menu-item", className)} {...props}>
      {children}
      <Base.RadioItemIndicator className="bui-menu-item-indicator">{indicator}</Base.RadioItemIndicator>
    </Base.RadioItem>
  );
});

export type MenuSubmenuTriggerProps = Base.SubmenuTrigger.Props & {
  /** In place of "›". */
  icon?: React.ReactNode;
};
export const MenuSubmenuTrigger = React.forwardRef<HTMLElement, MenuSubmenuTriggerProps>(function MenuSubmenuTrigger({ className, children, icon = "›", ...props }, ref) {
  return (
    <Base.SubmenuTrigger ref={ref} className={cx("bui-menu-item", className)} {...props}>
      {children} <span aria-hidden="true">{icon}</span>
    </Base.SubmenuTrigger>
  );
});

export type MenuGroupLabelProps = Base.GroupLabel.Props;
export const MenuGroupLabel = React.forwardRef<HTMLDivElement, MenuGroupLabelProps>(function MenuGroupLabel({ className, ...props }, ref) {
  return <Base.GroupLabel ref={ref} className={cx("bui-menu-group-label", className)} {...props} />;
});

export type MenuSeparatorProps = Base.Separator.Props;
export const MenuSeparator = React.forwardRef<HTMLDivElement, MenuSeparatorProps>(function MenuSeparator({ className, ...props }, ref) {
  return <Base.Separator ref={ref} className={cx("bui-menu-separator", className)} {...props} />;
});

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
