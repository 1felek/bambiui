import * as React from "react";
import { Button, type ButtonProps } from "./button";
import { cx } from "./cx";

export { Input as InputGroupInput } from "./input";

export type InputGroupProps = React.ComponentPropsWithoutRef<"div">;
/** The frame. It takes its states from the control in it, so `disabled` belongs there. */
export const InputGroup = React.forwardRef<HTMLDivElement, InputGroupProps>(function InputGroup({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-input-group", className)} {...props} />;
});

export type InputGroupAddonProps = React.ComponentPropsWithoutRef<"span"> & {
  /** `block` is a row of its own, above or below the control, and a `div`. */
  align?: "block" | undefined;
  variant?: "filled" | undefined;
};
/** An icon, a text or a row beside the control. Use `aria-hidden` when it only decorates. */
export const InputGroupAddon = React.forwardRef<HTMLElement, InputGroupAddonProps>(function InputGroupAddon({ className, align, variant, ...props }, ref) {
  const Element = align === "block" ? "div" : "span";
  return <Element ref={ref as React.Ref<HTMLDivElement>} className={cx("bui-input-group-addon", className)} data-align={align} data-variant={variant} {...props} />;
});

export type InputGroupButtonProps = ButtonProps & {
  /** At the end of a row with `align="block"`. */
  end?: boolean | undefined;
  /** As wide as it is high. The button then needs an `aria-label`. */
  iconOnly?: boolean | undefined;
};
/** A `Button` that fits into the frame. */
export const InputGroupButton = React.forwardRef<HTMLElement, InputGroupButtonProps>(function InputGroupButton({ className, end, iconOnly, ...props }, ref) {
  return <Button ref={ref} className={cx("bui-input-group-button", end ? cx("bui-input-group-end", className) : className)} data-icon={iconOnly ? "" : undefined} {...props} />;
});
