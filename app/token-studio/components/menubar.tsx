"use client";
import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { Menubar as Base } from "@base-ui/react/menubar";
import { cx } from "./cx";

export {
  Menu as MenubarMenu, MenuCheckboxItem as MenubarCheckboxItem, MenuGroup as MenubarGroup, MenuGroupLabel as MenubarGroupLabel, MenuItem as MenubarItem, MenuLinkItem as MenubarLinkItem,
  MenuPopup as MenubarPopup, MenuRadioGroup as MenubarRadioGroup, MenuRadioItem as MenubarRadioItem, MenuSeparator as MenubarSeparator,
  MenuSubmenu as MenubarSubmenu, MenuSubmenuPopup as MenubarSubmenuPopup, MenuSubmenuTrigger as MenubarSubmenuTrigger,
} from "./menu";

export type MenubarProps = Base.Props;
/** The bar, with one `MenubarMenu` for each menu. Name it with `aria-label`. */
export const Menubar = React.forwardRef<HTMLDivElement, MenubarProps>(function Menubar({ className, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-menubar", className)} {...props} />;
});

export type MenubarTriggerProps<Payload = unknown> = Menu.Trigger.Props<Payload>;
export const MenubarTrigger = React.forwardRef<HTMLButtonElement, MenubarTriggerProps>(function MenubarTrigger({ className, ...props }, ref) {
  return <Menu.Trigger ref={ref} className={cx("bui-menubar-trigger", className)} {...props} />;
}) as typeof Menu.Trigger;
