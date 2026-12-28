import * as React from "react";
import { cx } from "./cx";

export type SkeletonProps = React.ComponentPropsWithoutRef<"span"> & {
  shape?: "circle" | "text" | undefined;
  animation?: "none" | "wave" | undefined;
};
/** One shape, as large as what it stands for: set that with `style` or `className`. Screen readers skip it, so say what is loading in a `SkeletonHidden`. */
export const Skeleton = React.forwardRef<HTMLSpanElement, SkeletonProps>(function Skeleton({ className, shape, animation, ...props }, ref) {
  return <span ref={ref} className={cx("bui-skeleton", className)} data-shape={shape} data-animation={animation} aria-hidden="true" {...props} />;
});

export type SkeletonStackProps = React.ComponentPropsWithoutRef<"div">;
/** Shapes below each other. */
export const SkeletonStack = React.forwardRef<HTMLDivElement, SkeletonStackProps>(function SkeletonStack({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-skeleton-stack", className)} {...props} />;
});

export type SkeletonRowProps = React.ComponentPropsWithoutRef<"div">;
/** Shapes beside each other. */
export const SkeletonRow = React.forwardRef<HTMLDivElement, SkeletonRowProps>(function SkeletonRow({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-skeleton-row", className)} {...props} />;
});

export type SkeletonHiddenProps = React.ComponentPropsWithoutRef<"span">;
/** A text for screen readers only. Put it with `role="status"` in the region that has `aria-busy`. */
export const SkeletonHidden = React.forwardRef<HTMLSpanElement, SkeletonHiddenProps>(function SkeletonHidden({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-skeleton-hidden", className)} {...props} />;
});
