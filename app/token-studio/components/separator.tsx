"use client";
import * as React from "react";
import { Separator as Base } from "@base-ui/react/separator";
import { cx } from "./cx";

export type SeparatorProps = Base.Props;
/** Give it `aria-hidden` when the line only decorates. */
export const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(function Separator({ className, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-separator", className)} {...props} />;
});
