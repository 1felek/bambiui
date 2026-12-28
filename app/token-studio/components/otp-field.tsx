"use client";
import * as React from "react";
import { OTPField as Base } from "@base-ui/react/otp-field";
import { cx } from "./cx";

export type OTPFieldProps = Base.Root.Props;
/** Holds one `OTPFieldInput` per character; `length` is their number. */
export const OTPField = React.forwardRef<HTMLDivElement, OTPFieldProps>(function OTPField({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-otp-field", className)} {...props} />;
});

export type OTPFieldInputProps = Base.Input.Props;
/** The label names the first one. Each of the others needs an `aria-label`, such as "Character 2 of 6". */
export const OTPFieldInput = React.forwardRef<HTMLInputElement, OTPFieldInputProps>(function OTPFieldInput({ className, ...props }, ref) {
  return <Base.Input ref={ref} className={cx("bui-otp-field-input", className)} {...props} />;
});

export type OTPFieldSeparatorProps = React.ComponentPropsWithoutRef<typeof Base.Separator>;
export const OTPFieldSeparator = React.forwardRef<HTMLDivElement, OTPFieldSeparatorProps>(function OTPFieldSeparator({ className, ...props }, ref) {
  return <Base.Separator ref={ref} className={cx("bui-otp-field-separator", className)} {...props} />;
});
