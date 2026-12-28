"use client";
import * as React from "react";
import { Combobox as Base } from "@base-ui/react/combobox";
import { cx } from "./cx";

export const Combobox = Base.Root;
export const ComboboxValue = Base.Value;
export const ComboboxList = Base.List;
export const ComboboxGroup = Base.Group;
export const ComboboxCollection = Base.Collection;
export const useComboboxFilter = Base.useFilter;

export type ComboboxInputGroupProps = Base.InputGroup.Props;
/** The box around the input, its buttons and its chips. */
export const ComboboxInputGroup = React.forwardRef<HTMLDivElement, ComboboxInputGroupProps>(function ComboboxInputGroup({ className, ...props }, ref) {
  return <Base.InputGroup ref={ref} className={cx("bui-combobox-control", className)} {...props} />;
});

export type ComboboxInputProps = Base.Input.Props;
export const ComboboxInput = React.forwardRef<HTMLInputElement, ComboboxInputProps>(function ComboboxInput({ className, ...props }, ref) {
  return <Base.Input ref={ref} className={cx("bui-combobox-input", className)} {...props} />;
});

export type ComboboxClearProps = Base.Clear.Props;
export const ComboboxClear = React.forwardRef<HTMLButtonElement, ComboboxClearProps>(function ComboboxClear({ className, children = "×", ...props }, ref) {
  return <Base.Clear ref={ref} className={cx("bui-combobox-button", className)} aria-label="Clear" {...props}>{children}</Base.Clear>;
});

export type ComboboxTriggerProps = Base.Trigger.Props;
/** The arrow next to the input. */
export const ComboboxTrigger = React.forwardRef<HTMLButtonElement, ComboboxTriggerProps>(function ComboboxTrigger({ className, children = <Chevron />, ...props }, ref) {
  return <Base.Trigger ref={ref} className={cx("bui-combobox-button", className)} aria-label="Show options" {...props}>{children}</Base.Trigger>;
});

export type ComboboxValueTriggerProps = ComboboxTriggerProps;
/** The whole control as one button that shows the value, for a popup with a `ComboboxSearch`. Name it with `aria-label`. */
export const ComboboxValueTrigger = React.forwardRef<HTMLButtonElement, ComboboxValueTriggerProps>(function ComboboxValueTrigger({ className, children = <Base.Value />, ...props }, ref) {
  return (
    <Base.Trigger ref={ref} className={cx("bui-combobox-control", className)} {...props}>
      {children}
      <Chevron />
    </Base.Trigger>
  );
});

export type ComboboxSearchProps = ComboboxInputProps;
/** The input inside the popup. The popup is then a dialog and needs an `aria-label` of its own. */
export const ComboboxSearch = React.forwardRef<HTMLInputElement, ComboboxSearchProps>(function ComboboxSearch({ className, ...props }, ref) {
  return <Base.Input ref={ref} className={cx("bui-combobox-search", className)} {...props} />;
});

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type ComboboxPopupProps = Base.Popup.Props & Position & {
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};
/** The popup, with its portal and positioner. */
export const ComboboxPopup = React.forwardRef<HTMLDivElement, ComboboxPopupProps>(function ComboboxPopup(
  { className, side, align, sideOffset = 6, alignOffset, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-combobox-popup", className)} {...props} />
      </Base.Positioner>
    </Base.Portal>
  );
});

export type ComboboxEmptyProps = Base.Empty.Props;
/** Shown when nothing matches. It stays in the page, so screen readers hear the change. */
export const ComboboxEmpty = React.forwardRef<HTMLDivElement, ComboboxEmptyProps>(function ComboboxEmpty({ children, ...props }, ref) {
  return <Base.Empty ref={ref} {...props}><div className="bui-combobox-empty">{children}</div></Base.Empty>;
});

export type ComboboxItemProps = Base.Item.Props & {
  /** In place of the check mark. */
  indicator?: React.ReactNode;
};
export const ComboboxItem = React.forwardRef<HTMLDivElement, ComboboxItemProps>(function ComboboxItem({ className, children, indicator = <Check />, ...props }, ref) {
  return (
    <Base.Item ref={ref} className={cx("bui-combobox-item", className)} {...props}>
      {children}
      <Base.ItemIndicator className="bui-combobox-item-indicator">{indicator}</Base.ItemIndicator>
    </Base.Item>
  );
});

export type ComboboxGroupLabelProps = Base.GroupLabel.Props;
export const ComboboxGroupLabel = React.forwardRef<HTMLDivElement, ComboboxGroupLabelProps>(function ComboboxGroupLabel({ className, ...props }, ref) {
  return <Base.GroupLabel ref={ref} className={cx("bui-combobox-group-label", className)} {...props} />;
});

export type ComboboxSeparatorProps = Base.Separator.Props;
export const ComboboxSeparator = React.forwardRef<HTMLDivElement, ComboboxSeparatorProps>(function ComboboxSeparator({ className, ...props }, ref) {
  return <Base.Separator ref={ref} className={cx("bui-combobox-separator", className)} {...props} />;
});

export type ComboboxChipsProps = Base.Chips.Props;
/** The chosen items of a `multiple` combobox, and the input after them. Name it with `aria-label`. */
export const ComboboxChips = React.forwardRef<HTMLDivElement, ComboboxChipsProps>(function ComboboxChips({ className, ...props }, ref) {
  return <Base.Chips ref={ref} className={cx("bui-combobox-chips", className)} {...props} />;
});

export type ComboboxChipProps = Base.Chip.Props;
export const ComboboxChip = React.forwardRef<HTMLDivElement, ComboboxChipProps>(function ComboboxChip({ className, ...props }, ref) {
  return <Base.Chip ref={ref} className={cx("bui-combobox-chip", className)} {...props} />;
});

export type ComboboxChipRemoveProps = Base.ChipRemove.Props & {
  /** Says what is removed, such as "Remove Fig". */
  "aria-label": string;
};
export const ComboboxChipRemove = React.forwardRef<HTMLButtonElement, ComboboxChipRemoveProps>(function ComboboxChipRemove({ className, children = "×", ...props }, ref) {
  return <Base.ChipRemove ref={ref} className={cx("bui-combobox-chip-remove", className)} {...props}>{children}</Base.ChipRemove>;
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
