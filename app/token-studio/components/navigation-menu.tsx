"use client";
import * as React from "react";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { cx } from "./cx";

export type NavigationMenuProps<Value = unknown> = Base.Root.Props<Value>;
/** The `nav`. Name it with `aria-label` when the page has more than one. */
export const NavigationMenu = React.forwardRef<HTMLElement, NavigationMenuProps>(function NavigationMenu({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-navigation-menu", className)} data-orientation={props.orientation} {...props} />;
}) as typeof Base.Root;

export type NavigationMenuListProps = Base.List.Props;
export const NavigationMenuList = React.forwardRef<HTMLUListElement, NavigationMenuListProps>(function NavigationMenuList({ className, ...props }, ref) {
  return <Base.List ref={ref} className={cx("bui-navigation-menu-list", className)} {...props} />;
});

export const NavigationMenuItem = Base.Item;

export type NavigationMenuTriggerProps = Base.Trigger.Props & {
  /** In place of the arrow. */
  icon?: React.ReactNode;
};
/** Opens the `NavigationMenuContent` of its item. */
export const NavigationMenuTrigger = React.forwardRef<HTMLButtonElement, NavigationMenuTriggerProps>(function NavigationMenuTrigger({ className, children, icon = <Chevron />, ...props }, ref) {
  return (
    <Base.Trigger ref={ref} className={cx("bui-navigation-menu-trigger", className)} {...props}>
      {children}
      <Base.Icon className="bui-navigation-menu-icon">{icon}</Base.Icon>
    </Base.Trigger>
  );
});

export type NavigationMenuTriggerLinkProps = Base.Link.Props;
/** A link in the bar itself, which looks like a trigger. `active` marks the current page. */
export const NavigationMenuTriggerLink = React.forwardRef<HTMLAnchorElement, NavigationMenuTriggerLinkProps>(function NavigationMenuTriggerLink({ className, ...props }, ref) {
  return <Base.Link ref={ref} className={cx("bui-navigation-menu-trigger", className)} {...props} />;
});

export type NavigationMenuContentProps = Base.Content.Props;
export const NavigationMenuContent = React.forwardRef<HTMLDivElement, NavigationMenuContentProps>(function NavigationMenuContent({ className, ...props }, ref) {
  return <Base.Content ref={ref} className={cx("bui-navigation-menu-content", className)} {...props} />;
});

export type NavigationMenuLinkProps = Base.Link.Props;
/** A link in the content of an item. `active` marks the current page. */
export const NavigationMenuLink = React.forwardRef<HTMLAnchorElement, NavigationMenuLinkProps>(function NavigationMenuLink({ className, ...props }, ref) {
  return <Base.Link ref={ref} className={cx("bui-navigation-menu-link", className)} {...props} />;
});

export type NavigationMenuLinkTitleProps = React.ComponentPropsWithoutRef<"span">;
export const NavigationMenuLinkTitle = React.forwardRef<HTMLSpanElement, NavigationMenuLinkTitleProps>(function NavigationMenuLinkTitle({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-navigation-menu-link-title", className)} {...props} />;
});

export type NavigationMenuLinkDescriptionProps = React.ComponentPropsWithoutRef<"span">;
export const NavigationMenuLinkDescription = React.forwardRef<HTMLSpanElement, NavigationMenuLinkDescriptionProps>(function NavigationMenuLinkDescription({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-navigation-menu-link-description", className)} {...props} />;
});

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type NavigationMenuPopupProps = Base.Popup.Props & Position & {
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** Where the content of every item opens, with its portal and positioner. Put one after the list. */
export const NavigationMenuPopup = React.forwardRef<HTMLElement, NavigationMenuPopupProps>(function NavigationMenuPopup(
  { className, children = <Base.Viewport className="bui-navigation-menu-viewport" />, side, align, sideOffset = 8, alignOffset, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner bui-navigation-menu-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-navigation-menu-popup", className)} {...props}>{children}</Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
});

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}
