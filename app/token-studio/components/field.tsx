"use client";
import * as React from "react";
import { Field as Base } from "@base-ui/react/field";
import { cx } from "./cx";

export { Input as FieldControl } from "./input";
/** For one of several options in a field, such as a radio button, with a label of its own. */
export const FieldItem = Base.Item;

export type FieldProps = Base.Root.Props;
export const Field = React.forwardRef<HTMLDivElement, FieldProps>(function Field({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-field", className)} {...props} />;
});

export type FieldLabelProps = Base.Label.Props;
export const FieldLabel = React.forwardRef<HTMLElement, FieldLabelProps>(function FieldLabel({ className, ...props }, ref) {
  return <Base.Label ref={ref} className={cx("bui-field-label", className)} {...props} />;
});

export type FieldDescriptionProps = Base.Description.Props;
export const FieldDescription = React.forwardRef<HTMLParagraphElement, FieldDescriptionProps>(function FieldDescription({ className, ...props }, ref) {
  return <Base.Description ref={ref} className={cx("bui-field-description", className)} {...props} />;
});

export type FieldErrorProps = Base.Error.Props;
export const FieldError = React.forwardRef<HTMLDivElement, FieldErrorProps>(function FieldError({ className, ...props }, ref) {
  return <Base.Error ref={ref} className={cx("bui-field-error", className)} {...props} />;
});
