import * as React from "react";
import { Button, type ButtonProps } from "./button";
import { cx } from "./cx";

export type ButtonGroupProps = React.ComponentPropsWithoutRef<"div"> & {
  /** Of the group: every button in it follows. */
  size?: "small" | "large" | undefined;
  orientation?: "vertical" | undefined;
};
/** Joins the buttons, inputs and texts that are directly in it. Give it a name with `aria-label`. */
export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup({ className, size, orientation, ...props }, ref) {
  return <div ref={ref} className={cx("bui-button-group", className)} data-size={size} data-orientation={orientation} role="group" {...props} />;
});

export type ButtonGroupButtonProps = ButtonProps & {
  /** As wide as it is high. The button then needs an `aria-label`. */
  iconOnly?: boolean | undefined;
};
/** A `Button`, which works in a group too, with `iconOnly`. */
export const ButtonGroupButton = React.forwardRef<HTMLElement, ButtonGroupButtonProps>(function ButtonGroupButton({ iconOnly, ...props }, ref) {
  return <Button ref={ref} data-icon={iconOnly ? "" : undefined} {...props} />;
});

export type ButtonGroupDividerProps = React.ComponentPropsWithoutRef<"span">;
/** A line between two filled buttons, which have no border of their own. */
export const ButtonGroupDivider = React.forwardRef<HTMLSpanElement, ButtonGroupDividerProps>(function ButtonGroupDivider({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-button-group-divider", className)} aria-hidden="true" {...props} />;
});

export type ButtonGroupTextProps = React.ComponentPropsWithoutRef<"span">;
export const ButtonGroupText = React.forwardRef<HTMLSpanElement, ButtonGroupTextProps>(function ButtonGroupText({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-button-group-text", className)} {...props} />;
});
