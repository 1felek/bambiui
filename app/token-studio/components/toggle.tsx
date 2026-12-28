"use client";
import * as React from "react";
import { Toggle as Base } from "@base-ui/react/toggle";
import { cx } from "./cx";

export type ToggleProps<Value extends string = string> = Base.Props<Value>;
/** A button that stays pressed. Keep its name the same in both states. */
export const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(function Toggle({ className, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-toggle", className)} {...props} />;
}) as typeof Base;
