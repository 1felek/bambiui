import type { ReactNode } from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cx } from "./cx";

/*
 * Studio chrome primitives. These use the fixed `--studio-*` tokens in
 * globals.css and are intentionally independent of the user's design system.
 */

type ButtonBaseProps = Omit<BaseButton.Props, "className"> & {
  /** Visual hierarchy: one `primary` action per region, `ghost` for low-emphasis actions. */
  variant?: "primary" | "secondary" | "ghost";
  startIcon?: ReactNode;
  fullWidth?: boolean;
  className?: string;
};

export type ButtonProps = ButtonBaseProps &
  (
    | { iconOnly?: false }
    /** Icon-only buttons have no visible text, so an accessible name is required. */
    | { iconOnly: true; "aria-label": string }
  );

export function Button({
  variant = "secondary",
  iconOnly = false,
  fullWidth = false,
  startIcon,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      {...props}
      className={cx("studio-button", className)}
      data-variant={variant}
      data-icon-only={iconOnly || undefined}
      data-full-width={fullWidth || undefined}
    >
      {startIcon}
      {iconOnly ? children : <span data-slot="label">{children}</span>}
    </BaseButton>
  );
}
