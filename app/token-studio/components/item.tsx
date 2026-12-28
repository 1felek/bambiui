import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "./cx";

export type ItemProps = useRender.ComponentProps<"div"> & {
  size?: "small" | undefined;
  variant?: "outline" | "filled" | undefined;
};
/** A row. `render={<a href="…" />}` or a `button` makes all of it one control, with no other inside; its `div` parts then take `render={<span />}`. */
export const Item = React.forwardRef<HTMLDivElement, ItemProps>(function Item({ className, render, size, variant, ...props }, ref) {
  return useRender({ defaultTagName: "div", render, ref, props: { className: cx("bui-item", className), "data-size": size, "data-variant": variant, ...props } });
});

export type ItemMediaProps = React.ComponentPropsWithoutRef<"span"> & {
  /** A tile behind an icon. */
  variant?: "icon" | undefined;
};
export const ItemMedia = React.forwardRef<HTMLSpanElement, ItemMediaProps>(function ItemMedia({ className, variant, ...props }, ref) {
  return <span ref={ref} className={cx("bui-item-media", className)} data-variant={variant} {...props} />;
});

export type ItemImageProps = useRender.ComponentProps<"img"> & {
  /** What the picture shows, or "" when it only decorates. */
  alt: string;
};
/** Belongs in an `ItemMedia`. `render` takes a framework's image. */
export const ItemImage = React.forwardRef<HTMLImageElement, ItemImageProps>(function ItemImage({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "img", render, ref, props: { className: cx("bui-item-image", className), ...props } });
});

export type ItemContentProps = useRender.ComponentProps<"div">;
export const ItemContent = React.forwardRef<HTMLDivElement, ItemContentProps>(function ItemContent({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "div", render, ref, props: { className: cx("bui-item-content", className), ...props } });
});

export type ItemTitleProps = useRender.ComponentProps<"span">;
/** `render={<h3 />}` makes it a heading, whose size the page sets when it has no CSS reset. */
export const ItemTitle = React.forwardRef<HTMLSpanElement, ItemTitleProps>(function ItemTitle({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "span", render, ref, props: { className: cx("bui-item-title", className), ...props } });
});

export type ItemDescriptionProps = React.ComponentPropsWithoutRef<"span">;
export const ItemDescription = React.forwardRef<HTMLSpanElement, ItemDescriptionProps>(function ItemDescription({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-item-description", className)} {...props} />;
});

export type ItemActionsProps = useRender.ComponentProps<"div">;
/** Buttons, a short text or an `ItemChevron` at the end. */
export const ItemActions = React.forwardRef<HTMLDivElement, ItemActionsProps>(function ItemActions({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "div", render, ref, props: { className: cx("bui-item-actions", className), ...props } });
});

export type ItemHeaderProps = useRender.ComponentProps<"div">;
/** A line of its own above the content. */
export const ItemHeader = React.forwardRef<HTMLDivElement, ItemHeaderProps>(function ItemHeader({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "div", render, ref, props: { className: cx("bui-item-header", className), ...props } });
});

export type ItemFooterProps = useRender.ComponentProps<"div">;
/** A line of its own below the content. */
export const ItemFooter = React.forwardRef<HTMLDivElement, ItemFooterProps>(function ItemFooter({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "div", render, ref, props: { className: cx("bui-item-footer", className), ...props } });
});

export type ItemGroupProps = React.ComponentPropsWithoutRef<"ul"> & {
  /** Lines between the rows in place of a gap. */
  divided?: boolean | undefined;
};
/** A list. Write one `li` around each `Item`. */
export const ItemGroup = React.forwardRef<HTMLUListElement, ItemGroupProps>(function ItemGroup({ className, divided, ...props }, ref) {
  return <ul ref={ref} className={cx("bui-item-group", className)} data-divided={divided ? "" : undefined} {...props} />;
});

export type ItemChevronProps = React.ComponentPropsWithoutRef<"svg">;
/** Shows that the row leads somewhere. It points the other way from right to left. */
export const ItemChevron = React.forwardRef<SVGSVGElement, ItemChevronProps>(function ItemChevron({ className, children = <path d="m6 4 4 4-4 4" />, ...props }, ref) {
  return (
    <svg ref={ref} className={cx("bui-item-chevron", className)} viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
      {children}
    </svg>
  );
});
