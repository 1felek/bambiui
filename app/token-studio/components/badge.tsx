import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "./cx";

export type BadgeProps = useRender.ComponentProps<"span"> & {
  size?: "small" | "large" | undefined;
  /** Leave it out for the filled badge. */
  variant?: "soft" | "outline" | "ghost" | undefined;
  /** Leave it out for the primary color. The color says it to some people only, so the text has to as well. */
  tone?: "info" | "success" | "warning" | "danger" | "neutral" | "secondary" | undefined;
};
/** A short text. `render={<a href="…" />}` makes it a link. */
export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(function Badge({ className, render, size, variant, tone, ...props }, ref) {
  return useRender({ defaultTagName: "span", render, ref, props: { className: cx("bui-badge", className), "data-size": size, "data-variant": variant, "data-tone": tone, ...props } });
});

export type BadgeDotProps = React.ComponentPropsWithoutRef<"span">;
/** A dot in the color of the text. */
export const BadgeDot = React.forwardRef<HTMLSpanElement, BadgeDotProps>(function BadgeDot({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-badge-dot", className)} aria-hidden="true" {...props} />;
});

export type BadgeTextProps = React.ComponentPropsWithoutRef<"span">;
/** Shortens a text that does not fit. */
export const BadgeText = React.forwardRef<HTMLSpanElement, BadgeTextProps>(function BadgeText({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-badge-text", className)} {...props} />;
});

export type BadgeHiddenProps = React.ComponentPropsWithoutRef<"span">;
/** A text for screen readers only, such as what a number counts. */
export const BadgeHidden = React.forwardRef<HTMLSpanElement, BadgeHiddenProps>(function BadgeHidden({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-badge-hidden", className)} {...props} />;
});

export type BadgeRemoveProps = React.ComponentPropsWithoutRef<"button"> & {
  /** Says what is removed, such as "Remove Design". */
  "aria-label": string;
};
/** Goes away with its badge, so the app moves focus on, to the next one for example. */
export const BadgeRemove = React.forwardRef<HTMLButtonElement, BadgeRemoveProps>(function BadgeRemove({ className, children = <Cross />, ...props }, ref) {
  return <button ref={ref} type="button" className={cx("bui-badge-remove", className)} {...props}>{children}</button>;
});

function Cross() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="m4 4 8 8m0-8-8 8" />
    </svg>
  );
}
