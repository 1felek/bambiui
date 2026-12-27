"use client";
import * as React from "react";
import { Button as Base } from "@base-ui/react/button";
import { cx } from "./cx";

export type ButtonProps = Base.Props & {
  /** Leave it out for the filled button. */
  variant?: "soft" | "outline" | "ghost" | undefined;
};

export const Button = React.forwardRef<HTMLElement, ButtonProps>(function Button({ className, variant, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-button", className)} data-variant={variant} {...props} />;
});
