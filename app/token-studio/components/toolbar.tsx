"use client";
import * as React from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toolbar as Base } from "@base-ui/react/toolbar";
import { cx } from "./cx";

export type ToolbarProps = Base.Root.Props;
/** One Tab stop; the arrow keys move between its items. Give it a name with `aria-label`. */
export const Toolbar = React.forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-toolbar", className)} {...props} />;
});

export type ToolbarGroupProps = Base.Group.Props;
export const ToolbarGroup = React.forwardRef<HTMLDivElement, ToolbarGroupProps>(function ToolbarGroup({ className, ...props }, ref) {
  return <Base.Group ref={ref} className={cx("bui-toolbar-group", className)} {...props} />;
});

export type ToolbarButtonProps = Base.Button.Props;
/** Also the look of a trigger in a toolbar: `<MenuTrigger render={<ToolbarButton />}>`. */
export const ToolbarButton = React.forwardRef<HTMLButtonElement, ToolbarButtonProps>(function ToolbarButton({ className, ...props }, ref) {
  return <Base.Button ref={ref} className={cx("bui-toolbar-button", className)} {...props} />;
});

export type ToolbarLinkProps = Base.Link.Props;
export const ToolbarLink = React.forwardRef<HTMLAnchorElement, ToolbarLinkProps>(function ToolbarLink({ className, ...props }, ref) {
  return <Base.Link ref={ref} className={cx("bui-toolbar-link", className)} {...props} />;
});

export type ToolbarInputProps = Base.Input.Props;
export const ToolbarInput = React.forwardRef<HTMLInputElement, ToolbarInputProps>(function ToolbarInput({ className, ...props }, ref) {
  return <Base.Input ref={ref} className={cx("bui-toolbar-input", className)} {...props} />;
});

export type ToolbarSeparatorProps = Base.Separator.Props;
export const ToolbarSeparator = React.forwardRef<HTMLDivElement, ToolbarSeparatorProps>(function ToolbarSeparator({ className, ...props }, ref) {
  return <Base.Separator ref={ref} className={cx("bui-toolbar-separator", className)} {...props} />;
});

export type ToolbarToggleGroupProps<Value extends string = string> = ToggleGroup.Props<Value>;
/** Holds `ToolbarToggle`s that share a value. In a vertical toolbar it needs `orientation="vertical"` too. */
export const ToolbarToggleGroup = React.forwardRef<HTMLDivElement, ToolbarToggleGroupProps>(function ToolbarToggleGroup({ className, ...props }, ref) {
  return <ToggleGroup ref={ref} className={cx("bui-toolbar-group", className)} {...props} />;
}) as typeof ToggleGroup;

export type ToolbarToggleProps<Value extends string = string> = Toggle.Props<Value>;
/** A button that stays pressed, alone or in a `ToolbarToggleGroup`. */
export const ToolbarToggle = React.forwardRef<HTMLButtonElement, ToolbarToggleProps>(function ToolbarToggle(
  { className, style, render, nativeButton, value, pressed, defaultPressed, onPressedChange, ...props }, ref,
) {
  return (
    <Base.Button
      ref={ref} nativeButton={nativeButton} {...props}
      render={<Toggle className={cx("bui-toolbar-button", className)} style={style} render={render} nativeButton={nativeButton} value={value} pressed={pressed} defaultPressed={defaultPressed} onPressedChange={onPressedChange} />}
    />
  );
}) as typeof Toggle;
