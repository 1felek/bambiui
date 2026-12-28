"use client";
import * as React from "react";
import { Collapsible as Base } from "@base-ui/react/collapsible";
import { cx } from "./cx";

export type CollapsibleProps = Base.Root.Props;
export const Collapsible = React.forwardRef<HTMLDivElement, CollapsibleProps>(function Collapsible({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-collapsible", className)} {...props} />;
});

export type CollapsibleTriggerProps = Base.Trigger.Props & {
  /** In place of the arrow. Hide it from screen readers. */
  icon?: React.ReactNode;
};
/** Its text has to be right open and closed. */
export const CollapsibleTrigger = React.forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(function CollapsibleTrigger({ className, children, icon = <Chevron />, ...props }, ref) {
  return (
    <Base.Trigger ref={ref} className={cx("bui-collapsible-trigger", className)} {...props}>
      {children}
      <span className="bui-collapsible-icon">{icon}</span>
    </Base.Trigger>
  );
});

export type CollapsiblePanelProps = Base.Panel.Props;
/** `className` and `style` are for the part that changes its height, so put a padding of your own on a box inside. */
export const CollapsiblePanel = React.forwardRef<HTMLDivElement, CollapsiblePanelProps>(function CollapsiblePanel({ className, children, ...props }, ref) {
  return (
    <Base.Panel ref={ref} className={cx("bui-collapsible-panel", className)} {...props}>
      <div className="bui-collapsible-content">{children}</div>
    </Base.Panel>
  );
});

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}
