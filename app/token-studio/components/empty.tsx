import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "./cx";

export type EmptyProps = React.ComponentPropsWithoutRef<"div"> & {
  size?: "small" | undefined;
  variant?: "outline" | "filled" | undefined;
};
/** What a list or a page shows while there is nothing in it. */
export const Empty = React.forwardRef<HTMLDivElement, EmptyProps>(function Empty({ className, size, variant, ...props }, ref) {
  return <div ref={ref} className={cx("bui-empty", className)} data-size={size} data-variant={variant} {...props} />;
});

export type EmptyMediaProps = React.ComponentPropsWithoutRef<"div"> & {
  /** A tile behind an icon. */
  variant?: "icon" | undefined;
};
/** A picture. Give it `aria-hidden`, or its icon, when it only decorates. */
export const EmptyMedia = React.forwardRef<HTMLDivElement, EmptyMediaProps>(function EmptyMedia({ className, variant, ...props }, ref) {
  return <div ref={ref} className={cx("bui-empty-media", className)} data-variant={variant} {...props} />;
});

export type EmptyHeaderProps = React.ComponentPropsWithoutRef<"div">;
/** The title and the description. Where they replace results, give it `role="status"`. */
export const EmptyHeader = React.forwardRef<HTMLDivElement, EmptyHeaderProps>(function EmptyHeader({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-empty-header", className)} {...props} />;
});

export type EmptyTitleProps = useRender.ComponentProps<"h3">;
/** An `h3`. `render={<h2 />}` gives the level that fits the page. */
export const EmptyTitle = React.forwardRef<HTMLHeadingElement, EmptyTitleProps>(function EmptyTitle({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "h3", render, ref, props: { className: cx("bui-empty-title", className), ...props } });
});

export type EmptyDescriptionProps = React.ComponentPropsWithoutRef<"p">;
export const EmptyDescription = React.forwardRef<HTMLParagraphElement, EmptyDescriptionProps>(function EmptyDescription({ className, ...props }, ref) {
  return <p ref={ref} className={cx("bui-empty-description", className)} {...props} />;
});

export type EmptyActionsProps = React.ComponentPropsWithoutRef<"div">;
export const EmptyActions = React.forwardRef<HTMLDivElement, EmptyActionsProps>(function EmptyActions({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-empty-actions", className)} {...props} />;
});
