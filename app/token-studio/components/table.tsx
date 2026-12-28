import * as React from "react";
import { cx } from "./cx";

export type TableProps = React.ComponentPropsWithoutRef<"table"> & {
  /** Names the table and the box it scrolls in. */
  caption: React.ReactNode;
  striped?: boolean | undefined;
  density?: "compact" | undefined;
  /** Lines between the columns too. */
  lines?: "both" | undefined;
  /** What stays in view while the rest scrolls. */
  sticky?: "header" | "column" | undefined;
  /** Props of the box around the table, such as a `style` with a `maxHeight`. */
  box?: React.ComponentPropsWithoutRef<"div"> | undefined;
};

/**
 * A native table in a box that scrolls. Inside, write `thead`, `tbody`, `tr`, `th` and `td`.
 * `data-align="end"` on a cell aligns numbers, `data-fit=""` keeps a cell as narrow as its content, `data-selected` marks a row.
 */
export const Table = React.forwardRef<HTMLTableElement, TableProps>(function Table({ className, caption, striped, density, lines, sticky, box, children, ...props }, ref) {
  const id = React.useId();
  return (
    // The box scrolls when the table does not fit, so it has to be reachable with the keyboard.
    <div role="region" aria-labelledby={id} tabIndex={0} {...box} className={cx("bui-table-box", box?.className)}>
      <table ref={ref} className={cx("bui-table", className)} data-striped={striped ? "" : undefined} data-density={density} data-lines={lines} data-sticky={sticky} {...props}>
        <caption className="bui-table-caption" id={id}>{caption}</caption>
        {children}
      </table>
    </div>
  );
});

export type TableLayoutProps = React.ComponentPropsWithoutRef<"div">;
/** A table with a bar above or below it. */
export const TableLayout = React.forwardRef<HTMLDivElement, TableLayoutProps>(function TableLayout({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-table-layout", className)} {...props} />;
});

export type TableBarProps = React.ComponentPropsWithoutRef<"div">;
export const TableBar = React.forwardRef<HTMLDivElement, TableBarProps>(function TableBar({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-table-bar", className)} {...props} />;
});

export type TableStatusProps = React.ComponentPropsWithoutRef<"span">;
/** Text in a bar. Give the one that counts results `role="status"`. */
export const TableStatus = React.forwardRef<HTMLSpanElement, TableStatusProps>(function TableStatus({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-table-status", className)} {...props} />;
});

export type TableHiddenProps = React.ComponentPropsWithoutRef<"span">;
/** Text for screen readers only, such as the name of a column of buttons. */
export const TableHidden = React.forwardRef<HTMLSpanElement, TableHiddenProps>(function TableHidden({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-table-hidden", className)} {...props} />;
});

export type TableSkeletonProps = React.ComponentPropsWithoutRef<"span">;
export const TableSkeleton = React.forwardRef<HTMLSpanElement, TableSkeletonProps>(function TableSkeleton({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-table-skeleton", className)} {...props} />;
});

export type TableEmptyProps = React.ComponentPropsWithoutRef<"td">;
/** One cell over the whole width, for a table without rows. */
export const TableEmpty = React.forwardRef<HTMLTableCellElement, TableEmptyProps>(function TableEmpty({ className, ...props }, ref) {
  return <td ref={ref} className={cx("bui-table-empty", className)} {...props} />;
});

export type TableDetailProps = React.ComponentPropsWithoutRef<"td">;
/** One cell over the whole width, for the details of the row above. */
export const TableDetail = React.forwardRef<HTMLTableCellElement, TableDetailProps>(function TableDetail({ className, ...props }, ref) {
  return <td ref={ref} className={cx("bui-table-detail", className)} {...props} />;
});

export type TableSortProps = React.ComponentPropsWithoutRef<"button"> & {
  /** How this column is sorted now. Set `aria-sort` on its `th` as well. */
  sorted?: "asc" | "desc" | false | undefined;
};
/** The button in the head of a column. The app sorts. */
export const TableSort = React.forwardRef<HTMLButtonElement, TableSortProps>(function TableSort({ className, children, sorted, ...props }, ref) {
  return (
    <button ref={ref} type="button" className={cx("bui-table-sort", className)} data-sorted={sorted || undefined} {...props}>
      {children}
      <svg className="bui-table-sort-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <path data-part="up" d="m5 6.5 3-3 3 3" />
        <path data-part="down" d="m5 9.5 3 3 3-3" />
      </svg>
    </button>
  );
});

export type TableIconButtonProps = React.ComponentPropsWithoutRef<"button"> & { "aria-label": string };
/** A small button in a row. With `aria-expanded`, its icon turns. */
export const TableIconButton = React.forwardRef<HTMLButtonElement, TableIconButtonProps>(function TableIconButton({ className, ...props }, ref) {
  return <button ref={ref} type="button" className={cx("bui-table-icon", className)} {...props} />;
});
