"use client";
import * as React from "react";
import { Tabs as Base } from "@base-ui/react/tabs";
import { cx } from "./cx";

export type TabsProps = Base.Root.Props;
export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(function Tabs({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-tabs", className)} {...props} />;
});

export type TabsListProps = Base.List.Props;
/** The row of tabs, with the line under the active one. Name it with `aria-label`. */
export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(function TabsList({ className, children, ...props }, ref) {
  return (
    <Base.List ref={ref} className={cx("bui-tabs-list", className)} {...props}>
      {children}
      <Base.Indicator className="bui-tabs-indicator" />
    </Base.List>
  );
});

export type TabsTabProps = Base.Tab.Props;
export const TabsTab = React.forwardRef<HTMLElement, TabsTabProps>(function TabsTab({ className, ...props }, ref) {
  return <Base.Tab ref={ref} className={cx("bui-tabs-tab", className)} {...props} />;
});

export type TabsPanelProps = Base.Panel.Props;
export const TabsPanel = React.forwardRef<HTMLDivElement, TabsPanelProps>(function TabsPanel({ className, ...props }, ref) {
  return <Base.Panel ref={ref} className={cx("bui-tabs-panel", className)} {...props} />;
});
