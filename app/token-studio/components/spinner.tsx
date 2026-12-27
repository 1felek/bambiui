import * as React from "react";
import { cx } from "./cx";

export type SpinnerProps = React.ComponentPropsWithoutRef<"span"> & {
  size?: "small" | "large" | undefined;
  /** `current` takes the color of the text around it. */
  tone?: "current" | undefined;
};
/** The ring. Screen readers skip it, so say what is happening in a text next to it. */
export const Spinner = React.forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner({ className, size, tone, ...props }, ref) {
  return <span ref={ref} className={cx("bui-spinner", className)} data-size={size} data-tone={tone} aria-hidden="true" {...props} />;
});

export type SpinnerStatusProps = React.ComponentPropsWithoutRef<"span"> & {
  /** `vertical` puts the text below the ring. */
  orientation?: "vertical" | undefined;
};
/** Holds a `Spinner` and its text, and tells screen readers when the text changes. */
export const SpinnerStatus = React.forwardRef<HTMLSpanElement, SpinnerStatusProps>(function SpinnerStatus({ className, orientation, ...props }, ref) {
  return <span ref={ref} className={cx("bui-spinner-status", className)} data-orientation={orientation} role="status" {...props} />;
});

export type SpinnerHiddenProps = React.ComponentPropsWithoutRef<"span">;
/** A text for screen readers only. */
export const SpinnerHidden = React.forwardRef<HTMLSpanElement, SpinnerHiddenProps>(function SpinnerHidden({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-spinner-hidden", className)} {...props} />;
});
