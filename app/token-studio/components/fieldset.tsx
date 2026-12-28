"use client";
import * as React from "react";
import { Fieldset as Base } from "@base-ui/react/fieldset";
import { cx } from "./cx";

export type FieldsetProps = Base.Root.Props;
export const Fieldset = React.forwardRef<HTMLElement, FieldsetProps>(function Fieldset({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-fieldset", className)} {...props} />;
});

export type FieldsetLegendProps = Base.Legend.Props;
/** The name of the group. */
export const FieldsetLegend = React.forwardRef<HTMLDivElement, FieldsetLegendProps>(function FieldsetLegend({ className, ...props }, ref) {
  return <Base.Legend ref={ref} className={cx("bui-fieldset-legend", className)} {...props} />;
});
