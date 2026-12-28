import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "./cx";

export type PaginationProps = React.ComponentPropsWithoutRef<"nav"> & {
  size?: "small" | undefined;
  variant?: "outline" | undefined;
};
/** Links to the pages of a list. In another language, or with two on a page, give it an `aria-label`. */
export const Pagination = React.forwardRef<HTMLElement, PaginationProps>(function Pagination({ className, size, variant, ...props }, ref) {
  return <nav ref={ref} className={cx("bui-pagination", className)} data-size={size} data-variant={variant} aria-label="Pagination" {...props} />;
});

export type PaginationListProps = React.ComponentPropsWithoutRef<"ul">;
/** Write one `li` around each link and gap. */
export const PaginationList = React.forwardRef<HTMLUListElement, PaginationListProps>(function PaginationList({ className, ...props }, ref) {
  return <ul ref={ref} className={cx("bui-pagination-list", className)} {...props} />;
});

export type PaginationLinkProps = useRender.ComponentProps<"a"> & {
  /** The page that is open. */
  current?: boolean | undefined;
  /** For a step that leads nowhere, such as back from the first page. It has no `href` and no `onClick` then. Leave out a router's link in `render`: its address stays, and so do handlers written on that element. */
  disabled?: boolean | undefined;
  /** As wide as it is high. */
  iconOnly?: boolean | undefined;
};
/** A page or a step. Name it with `aria-label`, such as "Go to page 3". `render` takes a router's link or a `button`. */
export const PaginationLink = React.forwardRef<HTMLAnchorElement, PaginationLinkProps>(function PaginationLink({ className, render, current, disabled, iconOnly, ...props }, ref) {
  return useRender({
    defaultTagName: "a", render, ref,
    props: {
      className: cx("bui-pagination-link", className), "data-icon": iconOnly ? "" : undefined, "aria-current": current ? "page" : undefined,
      ...(disabled && { role: render ? undefined : "link", "aria-disabled": true }), ...props, ...(disabled && { href: undefined, onClick: undefined }),
    },
  });
});

export type PaginationGapProps = React.ComponentPropsWithoutRef<"span">;
/** Pages that are left out. */
export const PaginationGap = React.forwardRef<HTMLSpanElement, PaginationGapProps>(function PaginationGap({ className, children = "…", ...props }, ref) {
  return <span ref={ref} className={cx("bui-pagination-gap", className)} aria-hidden="true" {...props}>{children}</span>;
});

export type PaginationTextProps = React.ComponentPropsWithoutRef<"span">;
/** The word beside an arrow, which narrow screens hide. The link needs an `aria-label` then. */
export const PaginationText = React.forwardRef<HTMLSpanElement, PaginationTextProps>(function PaginationText({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-pagination-text", className)} {...props} />;
});

export type PaginationStatusProps = React.ComponentPropsWithoutRef<"span">;
/** The page that is open, or the rows, in words. Give it `role="status"` when it changes in place. */
export const PaginationStatus = React.forwardRef<HTMLSpanElement, PaginationStatusProps>(function PaginationStatus({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-pagination-status", className)} {...props} />;
});

export type PaginationSizeProps = React.ComponentPropsWithoutRef<"label">;
/** Holds a text and a `NativeSelect` for the rows per page. */
export const PaginationSize = React.forwardRef<HTMLLabelElement, PaginationSizeProps>(function PaginationSize({ className, ...props }, ref) {
  return <label ref={ref} className={cx("bui-pagination-size", className)} {...props} />;
});
