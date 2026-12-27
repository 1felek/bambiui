import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "./cx";

export type KbdProps = React.ComponentPropsWithoutRef<"kbd"> & {
  size?: "small" | "large" | undefined;
  variant?: "raised" | "plain" | undefined;
};
/** One key. */
export const Kbd = React.forwardRef<HTMLElement, KbdProps>(function Kbd({ className, size, variant, ...props }, ref) {
  return <kbd ref={ref} className={cx("bui-kbd", className)} data-size={size} data-variant={variant} {...props} />;
});

export type KbdGroupProps = useRender.ComponentProps<"kbd">;
/** Keys pressed together. For keys pressed one after the other, use `render={<span />}`. */
export const KbdGroup = React.forwardRef<HTMLElement, KbdGroupProps>(function KbdGroup({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "kbd", render, ref, props: { className: cx("bui-kbd-group", className), ...props } });
});

export type KbdHiddenProps = React.ComponentPropsWithoutRef<"span">;
/** The spoken name of a symbol, next to the symbol in a `span` with `aria-hidden`. */
export const KbdHidden = React.forwardRef<HTMLSpanElement, KbdHiddenProps>(function KbdHidden({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-kbd-hidden", className)} {...props} />;
});
