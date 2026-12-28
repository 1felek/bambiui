"use client";
import * as React from "react";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as Base } from "@base-ui/react/radio-group";
import { cx } from "./cx";

export type RadioGroupProps<Value = Base.Props["value"]> = Base.Props<Value> & {
  /** `horizontal` puts the options in a row. The arrow keys are the same. */
  orientation?: "horizontal" | undefined;
};
export const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup({ className, orientation, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-radio-group", className)} data-orientation={orientation} {...props} />;
}) as <Value>(props: RadioGroupProps<Value>) => React.JSX.Element;

export type RadioProps<Value = BaseRadio.Root.Props["value"]> = Omit<BaseRadio.Root.Props<Value>, "children"> & {
  /** In place of the dot. */
  indicator?: React.ReactNode;
};
/** The button alone. Give it a name: put it in a `RadioLabel` with its text, or use `aria-label`. */
export const Radio = React.forwardRef<HTMLSpanElement, RadioProps>(function Radio({ className, indicator, ...props }, ref) {
  return (
    <BaseRadio.Root ref={ref} className={cx("bui-radio", className)} {...props}>
      {indicator === undefined ? <BaseRadio.Indicator className="bui-radio-indicator" /> : <BaseRadio.Indicator>{indicator}</BaseRadio.Indicator>}
    </BaseRadio.Root>
  );
}) as <Value>(props: RadioProps<Value>) => React.JSX.Element;

export type RadioLabelProps = React.ComponentPropsWithoutRef<"label">;
/** Holds a `Radio` and its text. In a `Field`, put each option in a `FieldItem`, with `<FieldLabel render={<RadioLabel />}>`. */
export const RadioLabel = React.forwardRef<HTMLLabelElement, RadioLabelProps>(function RadioLabel({ className, ...props }, ref) {
  return <label ref={ref} className={cx("bui-radio-label", className)} {...props} />;
});
