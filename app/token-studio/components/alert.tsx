import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "./cx";

export type AlertProps = React.ComponentPropsWithoutRef<"div"> & {
  /** In place of the icon of the tone, or `false` for none. */
  icon?: React.ReactNode;
  /** `banner` is for the full width of a page. */
  shape?: "banner" | undefined;
  variant?: "soft" | "solid" | undefined;
  tone?: "info" | "success" | "warning" | "danger" | undefined;
};
/** A message in the page. One that appears later needs `role="status"` or `role="alert"`, best on an element that was there before. */
export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(function Alert({ className, children, icon, shape, variant, tone, ...props }, ref) {
  return (
    <div ref={ref} className={cx("bui-alert", className)} data-shape={shape} data-variant={variant} data-tone={tone} {...props}>
      {icon !== false && icon !== null && <span className="bui-alert-icon">{icon === undefined ? <Icon tone={tone ?? "info"} /> : icon}</span>}
      {children}
    </div>
  );
});

export type AlertContentProps = React.ComponentPropsWithoutRef<"div">;
/** All but the icon and the close button. */
export const AlertContent = React.forwardRef<HTMLDivElement, AlertContentProps>(function AlertContent({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-alert-content", className)} {...props} />;
});

export type AlertTitleProps = useRender.ComponentProps<"p">;
/** A `p`. `render={<h2 />}` makes it a heading, whose size the page sets when it has no CSS reset. */
export const AlertTitle = React.forwardRef<HTMLParagraphElement, AlertTitleProps>(function AlertTitle({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "p", render, ref, props: { className: cx("bui-alert-title", className), ...props } });
});

export type AlertDescriptionProps = useRender.ComponentProps<"p">;
/** A `p`. For a list or several paragraphs, use `render={<div />}`. */
export const AlertDescription = React.forwardRef<HTMLParagraphElement, AlertDescriptionProps>(function AlertDescription({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "p", render, ref, props: { className: cx("bui-alert-description", className), ...props } });
});

export type AlertActionsProps = React.ComponentPropsWithoutRef<"div">;
export const AlertActions = React.forwardRef<HTMLDivElement, AlertActionsProps>(function AlertActions({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-alert-actions", className)} {...props} />;
});

export type AlertActionProps = useRender.ComponentProps<"button">;
/** A button in the colors of the alert. `render={<a href="…" />}` makes it a link. */
export const AlertAction = React.forwardRef<HTMLButtonElement, AlertActionProps>(function AlertAction({ className, render, ...props }, ref) {
  return useRender({ defaultTagName: "button", render, ref, props: { className: cx("bui-alert-action", className), ...props } });
});

export type AlertCloseProps = React.ComponentPropsWithoutRef<"button">;
/** Goes away with its alert, so the app moves focus on, to what comes after it for example. */
export const AlertClose = React.forwardRef<HTMLButtonElement, AlertCloseProps>(function AlertClose({ className, children = <Cross />, ...props }, ref) {
  return <button ref={ref} type="button" className={cx("bui-alert-close", className)} aria-label="Dismiss" {...props}>{children}</button>;
});

const paths = {
  info: "M8 7.25v4M8 4.6v.1",
  success: "m5 8.25 2 2 4-4.5",
  warning: "M8 4.5v4M8 11.2v.1",
  danger: "m5.75 5.75 4.5 4.5m0-4.5-4.5 4.5",
};

function Icon({ tone }: { tone: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="8" cy="8" r="6.75" />
      <path d={paths[tone]} />
    </svg>
  );
}

function Cross() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 4 8 8m0-8-8 8" />
    </svg>
  );
}
