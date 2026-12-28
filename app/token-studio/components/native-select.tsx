"use client";
import * as React from "react";
import { Field as Base } from "@base-ui/react/field";
import { cx } from "./cx";

export type NativeSelectProps = Omit<React.ComponentPropsWithoutRef<"select">, "size" | "className" | "style"> & Pick<Base.Control.Props, "className" | "style"> & {
  size?: "small" | undefined;
  /** The `size` of HTML: how many options are in view. */
  htmlSize?: number | undefined;
  /** An `svg` in place of the arrow. There is none with `multiple`. */
  icon?: React.ReactNode;
  /** Props of the `span` around the `select`. */
  wrapper?: React.ComponentPropsWithoutRef<"span"> | undefined;
};

/** Base UI types them for an `input`. Without `strict`, TypeScript refuses to compare those with ours. */
type Handlers = keyof React.DOMAttributes<Element>;
/** The browser's own select. In a `Field` it gets the label, the description, the error and the states. */
export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(function NativeSelect(
  { className, children, size, htmlSize, icon = <Chevron />, wrapper, ...props }, ref,
) {
  return (
    <span data-size={size} {...wrapper} className={cx("bui-native-select", wrapper?.className)}>
      <Base.Control className={cx("bui-input", className)} {...(props as Omit<typeof props, Handlers> as Base.Control.Props)} render={<select ref={ref} size={htmlSize}>{children}</select>} />
      {!props.multiple && icon}
    </span>
  );
});

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}
