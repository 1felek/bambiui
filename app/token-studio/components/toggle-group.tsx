"use client";
import * as React from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as Base } from "@base-ui/react/toggle-group";
import { cx } from "./cx";

export type ToggleGroupProps<Value extends string = string> = Base.Props<Value>;
/** One choice of several, or more with `multiple`. The value is an array in both cases. */
export const ToggleGroup = React.forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup({ className, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-toggle-group", className)} {...props} />;
}) as typeof Base;

export type ToggleGroupItemProps<Value extends string = string> = Toggle.Props<Value>;
export const ToggleGroupItem = React.forwardRef<HTMLButtonElement, ToggleGroupItemProps>(function ToggleGroupItem({ className, ...props }, ref) {
  return <Toggle ref={ref} className={cx("bui-toggle-group-item", className)} {...props} />;
}) as typeof Toggle;
