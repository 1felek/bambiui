"use client";
import * as React from "react";
import { Checkbox as Base } from "@base-ui/react/checkbox";
import { cx } from "./cx";

export type CheckboxProps = Omit<Base.Root.Props, "children"> & {
  /** In place of the tick and the dash. */
  indicator?: React.ReactNode;
};
/** The box alone. Give it a name: put it in a `CheckboxLabel` with its text, or use `aria-label`. */
export const Checkbox = React.forwardRef<HTMLElement, CheckboxProps>(function Checkbox({ className, indicator, ...props }, ref) {
  return (
    <Base.Root ref={ref} className={cx("bui-checkbox", className)} {...props}>
      <Base.Indicator
        className="bui-checkbox-indicator"
        render={(mark, state) => <span {...mark}>{indicator === undefined ? <Mark dash={state.indeterminate} /> : indicator}</span>}
      />
    </Base.Root>
  );
});

export type CheckboxLabelProps = React.ComponentPropsWithoutRef<"label">;
/** Holds a `Checkbox` and its text. */
export const CheckboxLabel = React.forwardRef<HTMLLabelElement, CheckboxLabelProps>(function CheckboxLabel({ className, ...props }, ref) {
  return <label ref={ref} className={cx("bui-checkbox-label", className)} {...props} />;
});

function Mark({ dash }: { dash: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d={dash ? "M4 8h8" : "m3.5 8.5 3 3 6-7"} />
    </svg>
  );
}
