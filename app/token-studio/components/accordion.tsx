"use client";
import * as React from "react";
import { Accordion as Base } from "@base-ui/react/accordion";
import { cx } from "./cx";

export type AccordionProps<Value = Base.Root.Value[number]> = Base.Root.Props<Value>;
export const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(function Accordion({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-accordion", className)} {...props} />;
}) as typeof Base.Root;

export type AccordionItemProps = Base.Item.Props;
export const AccordionItem = React.forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem({ className, ...props }, ref) {
  return <Base.Item ref={ref} className={cx("bui-accordion-item", className)} {...props} />;
});

export type AccordionTriggerProps = Base.Trigger.Props & {
  /** Props of the heading around the button. It is an `h3`; `render: <h2 />` gives another level. */
  header?: Base.Header.Props | undefined;
  /** In place of the arrow. Hide it from screen readers. */
  icon?: React.ReactNode;
};
/** The button of an item, in its heading. */
export const AccordionTrigger = React.forwardRef<HTMLElement, AccordionTriggerProps>(function AccordionTrigger({ className, children, header, icon = <Chevron />, ...props }, ref) {
  return (
    <Base.Header {...header} className={cx("bui-accordion-header", header?.className)}>
      <Base.Trigger ref={ref} className={cx("bui-accordion-trigger", className)} {...props}>
        {children}
        <span className="bui-accordion-icon">{icon}</span>
      </Base.Trigger>
    </Base.Header>
  );
});

export type AccordionPanelProps = Base.Panel.Props;
/** `className` and `style` are for the part that changes its height, so put a padding of your own on a box inside. */
export const AccordionPanel = React.forwardRef<HTMLDivElement, AccordionPanelProps>(function AccordionPanel({ className, children, ...props }, ref) {
  return (
    <Base.Panel ref={ref} className={cx("bui-accordion-panel", className)} {...props}>
      <div className="bui-accordion-content">{children}</div>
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
