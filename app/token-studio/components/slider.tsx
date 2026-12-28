"use client";
import * as React from "react";
import { Slider as Base } from "@base-ui/react/slider";
import { cx } from "./cx";

export const SliderLabel = Base.Label;
export const SliderValue = Base.Value;

export type SliderProps<Value extends number | readonly number[] = number | readonly number[]> = Base.Root.Props<Value>;
/** The value is a number, or an array with one per thumb. */
export const Slider = React.forwardRef<HTMLDivElement, SliderProps>(function Slider({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-slider", className)} {...props} />;
}) as typeof Base.Root;

export type SliderHeaderProps = React.ComponentPropsWithoutRef<"div">;
/** The row above, for `SliderLabel` and `SliderValue`. */
export const SliderHeader = React.forwardRef<HTMLDivElement, SliderHeaderProps>(function SliderHeader({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-slider-header", className)} {...props} />;
});

export type SliderControlProps = Base.Control.Props;
/** The track with its filled part. Put one `SliderThumb` per value in it. */
export const SliderControl = React.forwardRef<HTMLDivElement, SliderControlProps>(function SliderControl({ className, children, ...props }, ref) {
  return (
    <Base.Control ref={ref} className={cx("bui-slider-control", className)} {...props}>
      <Base.Track className="bui-slider-track">
        <Base.Indicator className="bui-slider-indicator" />
        {children}
      </Base.Track>
    </Base.Control>
  );
});

export type SliderThumbProps = Base.Thumb.Props;
/** With several, each needs its `index` and a name of its own in `aria-label`. */
export const SliderThumb = React.forwardRef<HTMLDivElement, SliderThumbProps>(function SliderThumb({ className, ...props }, ref) {
  return <Base.Thumb ref={ref} className={cx("bui-slider-thumb", className)} {...props} />;
});
