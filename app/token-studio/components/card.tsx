import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "./cx";

export type CardProps = useRender.ComponentProps<"article"> & {
  size?: "small" | undefined;
  /** `horizontal` puts the picture beside a `CardBody`. */
  orientation?: "horizontal" | undefined;
  variant?: "elevated" | "filled" | undefined;
  /** Lines below the header and above the footer. */
  divided?: boolean | undefined;
};
/** An `article`. `render={<form />}` makes it another element. */
export const Card = React.forwardRef<HTMLElement, CardProps>(function Card({ className, render, size, orientation, variant, divided, ...props }, ref) {
  return useRender({
    defaultTagName: "article", render, ref,
    props: { className: cx("bui-card", className), "data-size": size, "data-orientation": orientation, "data-variant": variant, "data-divided": divided ? "" : undefined, ...props },
  });
});

export type CardHeaderProps = React.ComponentPropsWithoutRef<"header">;
export const CardHeader = React.forwardRef<HTMLElement, CardHeaderProps>(function CardHeader({ className, ...props }, ref) {
  return <header ref={ref} className={cx("bui-card-header", className)} {...props} />;
});

export type CardTitleProps = useRender.ComponentProps<"h3">;
/** An `h3`. `render={<h2 />}` gives the level that fits the page. */
export const CardTitle = React.forwardRef<HTMLHeadingElement, CardTitleProps>(function CardTitle({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "h3", render, ref, props: { className: cx("bui-card-title", className), ...props } });
});

export type CardDescriptionProps = React.ComponentPropsWithoutRef<"p">;
export const CardDescription = React.forwardRef<HTMLParagraphElement, CardDescriptionProps>(function CardDescription({ className, ...props }, ref) {
  return <p ref={ref} className={cx("bui-card-description", className)} {...props} />;
});

export type CardActionProps = useRender.ComponentProps<"div">;
/** At the end of the header. For a single button, use `render={<Button />}`. */
export const CardAction = React.forwardRef<HTMLDivElement, CardActionProps>(function CardAction({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "div", render, ref, props: { className: cx("bui-card-action", className), ...props } });
});

export type CardContentProps = React.ComponentPropsWithoutRef<"div">;
export const CardContent = React.forwardRef<HTMLDivElement, CardContentProps>(function CardContent({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-card-content", className)} {...props} />;
});

export type CardFooterProps = React.ComponentPropsWithoutRef<"footer">;
export const CardFooter = React.forwardRef<HTMLElement, CardFooterProps>(function CardFooter({ className, ...props }, ref) {
  return <footer ref={ref} className={cx("bui-card-footer", className)} {...props} />;
});

export type CardMediaProps = useRender.ComponentProps<"img"> & {
  /** What the picture shows, or "" when it only decorates. */
  alt: string;
};
/** A picture up to the edges. `render` takes a framework's image. */
export const CardMedia = React.forwardRef<HTMLImageElement, CardMediaProps>(function CardMedia({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "img", render, ref, props: { className: cx("bui-card-media", className), ...props } });
});

export type CardBodyProps = React.ComponentPropsWithoutRef<"div">;
/** Holds all that is beside the picture of a horizontal card. */
export const CardBody = React.forwardRef<HTMLDivElement, CardBodyProps>(function CardBody({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-card-body", className)} {...props} />;
});

export type CardLinkProps = useRender.ComponentProps<"a">;
/** A link in the title that covers the whole card, so the card can hold no other link or button. `render` takes a router's link. */
export const CardLink = React.forwardRef<HTMLAnchorElement, CardLinkProps>(function CardLink({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "a", render, ref, props: { className: cx("bui-card-link", className), ...props } });
});
