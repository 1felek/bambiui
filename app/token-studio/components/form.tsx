"use client";
import * as React from "react";
import { Form as Base } from "@base-ui/react/form";
import { cx } from "./cx";

export type FormProps<FormValues extends Base.Values = Base.Values> = Base.Props<FormValues>;
/** Holds `Field`s with a `name`. Your `errors` find their field by it, and the values you get have the same names. */
export const Form = React.forwardRef<HTMLFormElement, FormProps>(function Form({ className, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-form", className)} {...props} />;
}) as typeof Base;
