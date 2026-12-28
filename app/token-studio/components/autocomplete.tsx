"use client";
import * as React from "react";
import { Autocomplete as Base } from "@base-ui/react/autocomplete";
import { cx } from "./cx";

/** The value is always text. For a choice from a list, use a Combobox. */
export const Autocomplete = Base.Root;
export const AutocompleteList = Base.List;
export const AutocompleteGroup = Base.Group;
export const AutocompleteCollection = Base.Collection;
export const useAutocompleteFilter = Base.useFilter;

export type AutocompleteInputProps = Base.Input.Props;
/** Give it a name: a `FieldLabel`, a `label` or `aria-label`. */
export const AutocompleteInput = React.forwardRef<HTMLInputElement, AutocompleteInputProps>(function AutocompleteInput({ className, ...props }, ref) {
  return <Base.Input ref={ref} className={cx("bui-autocomplete-input", className)} {...props} />;
});

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type AutocompletePopupProps = Base.Popup.Props & Position & {
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};
/** The suggestions, with their portal and positioner. */
export const AutocompletePopup = React.forwardRef<HTMLDivElement, AutocompletePopupProps>(function AutocompletePopup(
  { className, side, align, sideOffset = 6, alignOffset, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-autocomplete-popup", className)} {...props} />
      </Base.Positioner>
    </Base.Portal>
  );
});

export type AutocompleteEmptyProps = Base.Empty.Props;
/** Shown when nothing matches. It stays in the page, so screen readers hear the change. */
export const AutocompleteEmpty = React.forwardRef<HTMLDivElement, AutocompleteEmptyProps>(function AutocompleteEmpty({ children, ...props }, ref) {
  return <Base.Empty ref={ref} {...props}><div className="bui-autocomplete-empty">{children}</div></Base.Empty>;
});

export type AutocompleteItemProps = Base.Item.Props;
export const AutocompleteItem = React.forwardRef<HTMLDivElement, AutocompleteItemProps>(function AutocompleteItem({ className, ...props }, ref) {
  return <Base.Item ref={ref} className={cx("bui-autocomplete-item", className)} {...props} />;
});

export type AutocompleteGroupLabelProps = Base.GroupLabel.Props;
export const AutocompleteGroupLabel = React.forwardRef<HTMLDivElement, AutocompleteGroupLabelProps>(function AutocompleteGroupLabel({ className, ...props }, ref) {
  return <Base.GroupLabel ref={ref} className={cx("bui-autocomplete-group-label", className)} {...props} />;
});

export type AutocompleteSeparatorProps = Base.Separator.Props;
export const AutocompleteSeparator = React.forwardRef<HTMLDivElement, AutocompleteSeparatorProps>(function AutocompleteSeparator({ className, ...props }, ref) {
  return <Base.Separator ref={ref} className={cx("bui-autocomplete-separator", className)} {...props} />;
});
