"use client";
import * as React from "react";
import { NumberField as Base } from "@base-ui/react/number-field";
import { cx } from "./cx";

export const NumberField = Base.Root;

export type NumberFieldGroupProps = Base.Group.Props;
/** The frame around the input and its buttons. */
export const NumberFieldGroup = React.forwardRef<HTMLDivElement, NumberFieldGroupProps>(function NumberFieldGroup({ className, ...props }, ref) {
  return <Base.Group ref={ref} className={cx("bui-number-field-group", className)} {...props} />;
});

export type NumberFieldDecrementProps = Base.Decrement.Props;
export const NumberFieldDecrement = React.forwardRef<HTMLButtonElement, NumberFieldDecrementProps>(function NumberFieldDecrement({ className, children = "−", ...props }, ref) {
  return <Base.Decrement ref={ref} className={cx("bui-number-field-button", className)} {...props}>{children}</Base.Decrement>;
});

export type NumberFieldIncrementProps = Base.Increment.Props;
export const NumberFieldIncrement = React.forwardRef<HTMLButtonElement, NumberFieldIncrementProps>(function NumberFieldIncrement({ className, children = "+", ...props }, ref) {
  return <Base.Increment ref={ref} className={cx("bui-number-field-button", className)} {...props}>{children}</Base.Increment>;
});

export type NumberFieldInputProps = Base.Input.Props;
export const NumberFieldInput = React.forwardRef<HTMLInputElement, NumberFieldInputProps>(function NumberFieldInput({ className, ...props }, ref) {
  return <Base.Input ref={ref} className={cx("bui-number-field-input", className)} {...props} />;
});

export type NumberFieldScrubAreaProps = Base.ScrubArea.Props & {
  /** What the pointer looks like while it drags, in place of "↔". */
  cursor?: React.ReactNode;
};
/** A text to drag. Only pointers can, so the input needs a name of its own. */
export const NumberFieldScrubArea = React.forwardRef<HTMLSpanElement, NumberFieldScrubAreaProps>(function NumberFieldScrubArea({ className, children, cursor = "↔", ...props }, ref) {
  return (
    <Base.ScrubArea ref={ref} className={cx("bui-number-field-scrub", className)} {...props}>
      {children}
      <Base.ScrubAreaCursor>{cursor}</Base.ScrubAreaCursor>
    </Base.ScrubArea>
  );
});
