"use client";
import * as React from "react";
import { Input as Base } from "@base-ui/react/input";
import { cx } from "./cx";

export type InputProps = Base.Props;

export const Input = React.forwardRef<HTMLElement, InputProps>(function Input({ className, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-input", className)} {...props} />;
});
