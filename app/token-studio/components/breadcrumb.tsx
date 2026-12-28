import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "./cx";

export type BreadcrumbProps = React.ComponentPropsWithoutRef<"nav">;
/** The way to this page. In another language, give it an `aria-label`. */
export const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb({ className, ...props }, ref) {
  return <nav ref={ref} className={cx("bui-breadcrumb", className)} aria-label="Breadcrumb" {...props} />;
});

export type BreadcrumbListProps = React.ComponentPropsWithoutRef<"ol">;
export const BreadcrumbList = React.forwardRef<HTMLOListElement, BreadcrumbListProps>(function BreadcrumbList({ className, ...props }, ref) {
  return <ol ref={ref} className={cx("bui-breadcrumb-list", className)} {...props} />;
});

export type BreadcrumbItemProps = React.ComponentPropsWithoutRef<"li">;
export const BreadcrumbItem = React.forwardRef<HTMLLIElement, BreadcrumbItemProps>(function BreadcrumbItem({ className, ...props }, ref) {
  return <li ref={ref} className={cx("bui-breadcrumb-item", className)} {...props} />;
});

export type BreadcrumbLinkProps = useRender.ComponentProps<"a">;
/** A page above this one. `render` takes a router's link. */
export const BreadcrumbLink = React.forwardRef<HTMLAnchorElement, BreadcrumbLinkProps>(function BreadcrumbLink({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "a", render, ref, props: { className: cx("bui-breadcrumb-link", className), ...props } });
});

export type BreadcrumbPageProps = React.ComponentPropsWithoutRef<"span">;
/** This page, the last step. */
export const BreadcrumbPage = React.forwardRef<HTMLSpanElement, BreadcrumbPageProps>(function BreadcrumbPage({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-breadcrumb-page", className)} aria-current="page" {...props} />;
});

export type BreadcrumbTextProps = React.ComponentPropsWithoutRef<"span">;
/** Shortens a long name inside a `BreadcrumbLink` or `BreadcrumbPage`. */
export const BreadcrumbText = React.forwardRef<HTMLSpanElement, BreadcrumbTextProps>(function BreadcrumbText({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-breadcrumb-text", className)} {...props} />;
});

export type BreadcrumbSeparatorProps = React.ComponentPropsWithoutRef<"li">;
/** Between two `BreadcrumbItem`s. Children replace the arrow, which points the other way from right to left. */
export const BreadcrumbSeparator = React.forwardRef<HTMLLIElement, BreadcrumbSeparatorProps>(function BreadcrumbSeparator({ className, children = <Chevron />, ...props }, ref) {
  return <li ref={ref} className={cx("bui-breadcrumb-separator", className)} role="presentation" aria-hidden="true" {...props}>{children}</li>;
});

export type BreadcrumbMenuButtonProps = React.ComponentPropsWithoutRef<"button">;
/** The look of a menu's trigger: `<MenuTrigger render={<BreadcrumbMenuButton />}>`. For steps that are left out, name it with `aria-label`. */
export const BreadcrumbMenuButton = React.forwardRef<HTMLButtonElement, BreadcrumbMenuButtonProps>(function BreadcrumbMenuButton({ className, ...props }, ref) {
  return <button ref={ref} type="button" className={cx("bui-breadcrumb-menu", className)} {...props} />;
});

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="m6 4 4 4-4 4" />
    </svg>
  );
}
