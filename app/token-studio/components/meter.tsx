"use client";
import * as React from "react";
import { Meter as Base } from "@base-ui/react/meter";
import { cx } from "./cx";

export type MeterProps = Base.Root.Props;
/** A measurement in a range, such as used storage. Name it with a `MeterLabel` or `aria-label`. */
export const Meter = React.forwardRef<HTMLDivElement, MeterProps>(function Meter({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-meter", className)} {...props} />;
});

export type MeterLabelProps = Base.Label.Props;
export const MeterLabel = React.forwardRef<HTMLSpanElement, MeterLabelProps>(function MeterLabel({ className, ...props }, ref) {
  return <Base.Label ref={ref} className={cx("bui-meter-label", className)} {...props} />;
});

export type MeterValueProps = Base.Value.Props;
/** The value as text, in the `format` of the `Meter`. A function as child writes it another way. */
export const MeterValue = React.forwardRef<HTMLSpanElement, MeterValueProps>(function MeterValue({ className, ...props }, ref) {
  return <Base.Value ref={ref} className={cx("bui-meter-value", className)} {...props} />;
});

export type MeterTrackProps = Base.Track.Props;
/** The bar, with its filled part. */
export const MeterTrack = React.forwardRef<HTMLDivElement, MeterTrackProps>(function MeterTrack({ className, children = <Base.Indicator className="bui-meter-indicator" />, ...props }, ref) {
  return <Base.Track ref={ref} className={cx("bui-meter-track", className)} {...props}>{children}</Base.Track>;
});
