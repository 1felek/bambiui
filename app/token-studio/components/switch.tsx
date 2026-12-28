"use client";
import * as React from "react";
import { Switch as Base } from "@base-ui/react/switch";
import { cx } from "./cx";

export type SwitchProps = Base.Root.Props;
/** The switch alone. Give it a name: put it in a `SwitchLabel` with its text, or use `aria-label`. */
export const Switch = React.forwardRef<HTMLElement, SwitchProps>(function Switch({ className, children = <Base.Thumb className="bui-switch-thumb" />, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-switch", className)} {...props}>{children}</Base.Root>;
});

export type SwitchLabelProps = React.ComponentPropsWithoutRef<"label">;
/** Holds a `Switch` and its text. */
export const SwitchLabel = React.forwardRef<HTMLLabelElement, SwitchLabelProps>(function SwitchLabel({ className, ...props }, ref) {
  return <label ref={ref} className={cx("bui-switch-label", className)} {...props} />;
});
