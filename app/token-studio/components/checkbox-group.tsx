"use client";
import * as React from "react";
import { CheckboxGroup as Base } from "@base-ui/react/checkbox-group";
import { CheckboxLabel, type CheckboxLabelProps } from "./checkbox";
import { cx } from "./cx";

export type CheckboxGroupProps = Base.Props;
/** Shares one value, an array, between the `Checkbox`es in it. With `allValues`, one that is `parent` ticks them all. */
export const CheckboxGroup = React.forwardRef<HTMLDivElement, CheckboxGroupProps>(function CheckboxGroup({ className, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-checkbox-group", className)} {...props} />;
});

export type CheckboxGroupItemProps = CheckboxLabelProps;
/** A `CheckboxLabel` that stands below the one of the `parent`, further in. */
export const CheckboxGroupItem = React.forwardRef<HTMLLabelElement, CheckboxGroupItemProps>(function CheckboxGroupItem({ className, ...props }, ref) {
  return <CheckboxLabel ref={ref} className={cx("bui-checkbox-group-item", className)} {...props} />;
});
