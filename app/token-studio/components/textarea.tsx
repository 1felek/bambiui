"use client";
import * as React from "react";
import { Field as Base } from "@base-ui/react/field";
import { cx } from "./cx";

export type TextareaProps = Omit<React.ComponentPropsWithoutRef<"textarea">, "className" | "style"> & Pick<Base.Control.Props, "className" | "style" | "onValueChange"> & {
  /** Grows with its text up to a limit, in browsers that have `field-sizing`. */
  autosize?: boolean | undefined;
  /** `none` takes away the corner to drag. */
  resize?: "none" | undefined;
};
/** Base UI types them for an `input`. Without `strict`, TypeScript refuses to compare those with ours. */
type Handlers = keyof React.DOMAttributes<Element>;
/** In a `Field` it gets the label, the description, the error and the states. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ className, autosize, resize, ...props }, ref) {
  return (
    <Base.Control
      className={cx("bui-input bui-textarea", className)} data-autosize={autosize ? "" : undefined} data-resize={resize}
      {...(props as Omit<typeof props, Handlers> as Base.Control.Props)} render={<textarea ref={ref} />}
    />
  );
});

export type TextareaFooterProps = React.ComponentPropsWithoutRef<"div">;
/** The row below, for a help text or an error, and the `TextareaCount`. */
export const TextareaFooter = React.forwardRef<HTMLDivElement, TextareaFooterProps>(function TextareaFooter({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-textarea-footer", className)} {...props} />;
});

export type TextareaCountProps = Base.Description.Props & {
  /** The text is too long. Say so in words as well. */
  over?: boolean | undefined;
};
/** Describes the control of its `Field`, and works only in one. You count. */
export const TextareaCount = React.forwardRef<HTMLParagraphElement, TextareaCountProps>(function TextareaCount({ className, over, ...props }, ref) {
  return <Base.Description ref={ref} className={cx("bui-textarea-count", className)} data-over={over ? "" : undefined} {...props} />;
});
