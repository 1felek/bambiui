"use client";
import * as React from "react";
import { Select as Base } from "@base-ui/react/select";
import { cx } from "./cx";

export const Select = Base.Root;
export const SelectValue = Base.Value;
export const SelectGroup = Base.Group;

export type SelectTriggerProps = Base.Trigger.Props & {
  /** In place of the arrow. */
  icon?: React.ReactNode;
};
export const SelectTrigger = React.forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger({ className, children, icon = <Chevron />, ...props }, ref) {
  return (
    <Base.Trigger ref={ref} className={cx("bui-select-trigger", className)} {...props}>
      {children}
      <Base.Icon className="bui-select-icon">{icon}</Base.Icon>
    </Base.Trigger>
  );
});

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset" | "alignItemWithTrigger">;
export type SelectPopupProps = Base.Popup.Props & Position & {
  /** Names the list for screen readers. */
  "aria-label"?: string | undefined;
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The list, with its portal and positioner. */
export const SelectPopup = React.forwardRef<HTMLDivElement, SelectPopupProps>(function SelectPopup(
  { className, children, side, align, sideOffset = 6, alignOffset, alignItemWithTrigger = false, positioner, portal, "aria-label": label, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} alignItemWithTrigger={alignItemWithTrigger} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-select-popup", className)} {...props}>
          <Base.List aria-label={label}>{children}</Base.List>
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
});

export type SelectItemProps = Base.Item.Props & {
  /** In place of the check mark. */
  indicator?: React.ReactNode;
};
export const SelectItem = React.forwardRef<HTMLElement, SelectItemProps>(function SelectItem({ className, children, indicator = <Check />, ...props }, ref) {
  return (
    <Base.Item ref={ref} className={cx("bui-select-item", className)} {...props}>
      <Base.ItemText>{children}</Base.ItemText>
      <Base.ItemIndicator className="bui-select-item-indicator">{indicator}</Base.ItemIndicator>
    </Base.Item>
  );
});

export type SelectGroupLabelProps = Base.GroupLabel.Props;
export const SelectGroupLabel = React.forwardRef<HTMLDivElement, SelectGroupLabelProps>(function SelectGroupLabel({ className, ...props }, ref) {
  return <Base.GroupLabel ref={ref} className={cx("bui-select-group-label", className)} {...props} />;
});

export type SelectSeparatorProps = Base.Separator.Props;
export const SelectSeparator = React.forwardRef<HTMLDivElement, SelectSeparatorProps>(function SelectSeparator({ className, ...props }, ref) {
  return <Base.Separator ref={ref} className={cx("bui-select-separator", className)} {...props} />;
});

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
