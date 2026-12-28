"use client";
import * as React from "react";
import { Progress as Base } from "@base-ui/react/progress";
import { cx } from "./cx";

export type ProgressProps = Base.Root.Props;
/** `value={null}` is for work whose end is not known. Name it with a `ProgressLabel` or `aria-label`. */
export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(function Progress({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-progress", className)} {...props} />;
});

export type ProgressLabelProps = Base.Label.Props;
export const ProgressLabel = React.forwardRef<HTMLSpanElement, ProgressLabelProps>(function ProgressLabel({ className, ...props }, ref) {
  return <Base.Label ref={ref} className={cx("bui-progress-label", className)} {...props} />;
});

export type ProgressValueProps = Base.Value.Props;
/** The value as text, in the `format` of the `Progress`. A function as child writes it another way. */
export const ProgressValue = React.forwardRef<HTMLSpanElement, ProgressValueProps>(function ProgressValue({ className, ...props }, ref) {
  return <Base.Value ref={ref} className={cx("bui-progress-value", className)} {...props} />;
});

export type ProgressTrackProps = Base.Track.Props;
/** The bar, with its filled part. */
export const ProgressTrack = React.forwardRef<HTMLDivElement, ProgressTrackProps>(function ProgressTrack({ className, children = <Base.Indicator className="bui-progress-indicator" />, ...props }, ref) {
  return <Base.Track ref={ref} className={cx("bui-progress-track", className)} {...props}>{children}</Base.Track>;
});
