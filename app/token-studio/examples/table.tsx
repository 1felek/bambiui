"use client";
import * as React from "react";
import { Button } from "@base-ui/react/button";
import { Checkbox } from "@base-ui/react/checkbox";
import { Input } from "@base-ui/react/input";
import { Menu } from "@base-ui/react/menu";
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createExpandedRowModel,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";

type Invoice = { id: string; client: string; status: "Paid" | "Open" | "Late"; amount: number };

const invoices: Invoice[] = [
  { id: "INV-104", client: "Forest Ltd", status: "Paid", amount: 1200 },
  { id: "INV-105", client: "Harbor Studio", status: "Open", amount: 640 },
  { id: "INV-106", client: "Nora Bakery", status: "Late", amount: 310 },
  { id: "INV-107", client: "Atlas Maps", status: "Paid", amount: 2150 },
  { id: "INV-108", client: "Birch Clinic", status: "Open", amount: 480 },
  { id: "INV-109", client: "Cedar Works", status: "Paid", amount: 975 },
  { id: "INV-110", client: "Delta Foods", status: "Late", amount: 1430 },
];
const money = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/* ---------- plain tables: only markup and classes ---------- */

type PlainProps = { rows?: Invoice[]; caption?: string; footer?: boolean; height?: number } & React.ComponentProps<"table">;

function Plain({ rows = invoices.slice(0, 4), caption = "Latest invoices", footer, height, ...props }: PlainProps) {
  const id = React.useId();
  return (
    // The box scrolls when the table does not fit, so it has to be reachable with the keyboard.
    <div className="bui-table-box" role="region" aria-labelledby={id} tabIndex={0} style={{ maxHeight: height }}>
      <table className="bui-table" {...props}>
        <caption className="bui-table-caption" id={id}>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Invoice</th>
            <th scope="col">Client</th>
            <th scope="col">Status</th>
            <th scope="col" data-align="end">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.id}</th>
              <td>{row.client}</td>
              <td>{row.status}</td>
              <td data-align="end">{money(row.amount)}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td className="bui-table-empty" colSpan={4}>No invoices yet.</td>
            </tr>
          )}
        </tbody>
        {footer && (
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>Total</th>
              <td data-align="end">{money(rows.reduce((sum, row) => sum + row.amount, 0))}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

export const Default = () => <Plain />;

export const Striped = () => <Plain data-striped="" />;

export const Compact = () => <Plain data-density="compact" />;

export const ColumnLines = () => <Plain data-lines="both" />;

export const CaptionAndTotal = () => <Plain caption="Invoices from December" footer />;

export const StickyHeader = () => <Plain rows={invoices} height={190} data-sticky="header" />;

export const PinnedFirstColumn = () => <Plain data-sticky="column" style={{ minWidth: 760 }} />;

export const Empty = () => <Plain rows={[]} />;

export const Loading = () => (
  <div className="bui-table-box" aria-busy="true">
    <table className="bui-table">
      <caption className="bui-table-caption">Loading invoices</caption>
      <tbody>
        {[0, 1, 2].map((row) => (
          <tr key={row}>
            {[0, 1, 2].map((cell) => (
              <td key={cell}><span className="bui-table-skeleton" /></td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

/* ---------- data table: TanStack Table keeps the state, Base UI the controls ---------- */

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowExpandingFeature,
  columnVisibilityFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  expandedRowModel: createExpandedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  filterFns: { includesString: filterFn_includesString },
});
const column = createColumnHelper<typeof features, Invoice>();
const columns = column.columns([
  column.accessor("id", { header: "Invoice", sortFn: "alphanumeric" }),
  column.accessor("client", { header: "Client", sortFn: "alphanumeric" }),
  column.accessor("status", { header: "Status", sortFn: "alphanumeric" }),
  column.accessor("amount", { header: "Amount", sortFn: "basic", cell: (info) => money(info.getValue()) }),
]);

type DataTableProps = { sort?: boolean; search?: boolean; select?: boolean; actions?: boolean; expand?: boolean; toggleColumns?: boolean; pageSize?: number };

function DataTable({ sort, search, select, actions, expand, toggleColumns, pageSize = invoices.length }: DataTableProps) {
  const id = React.useId();
  const table = useTable({
    features,
    columns,
    data: invoices,
    getRowId: (row) => row.id,
    enableSorting: Boolean(sort),
    getRowCanExpand: () => Boolean(expand),
    globalFilterFn: "includesString",
    initialState: {
      pagination: { pageIndex: 0, pageSize },
      sorting: sort ? [{ id: "client", desc: false }] : [],
      rowSelection: select ? { "INV-105": true } : {},
    },
  });
  const rows = table.getRowModel().rows;
  const found = table.getFilteredRowModel().rows.length;
  const picked = table.getFilteredSelectedRowModel().rows.length;
  const span = table.getVisibleLeafColumns().length + Number(Boolean(select)) + Number(Boolean(actions)) + Number(Boolean(expand));

  return (
    <div className="bui-table-layout">
      {(search || toggleColumns) && (
        <div className="bui-table-bar">
          {search && (
            <Input
              className="bui-input bui-table-search"
              placeholder="Search invoices"
              aria-label="Search invoices"
              onValueChange={(value) => table.setGlobalFilter(value)}
            />
          )}
          {toggleColumns && (
            <Menu.Root>
              <Menu.Trigger className="bui-button" data-variant="outline">Columns</Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner className="bui-positioner" sideOffset={6} align="end">
                  <Menu.Popup className="bui-menu-popup">
                    {table.getAllLeafColumns().slice(1).map((item) => (
                      <Menu.CheckboxItem
                        key={item.id}
                        className="bui-menu-item"
                        checked={item.getIsVisible()}
                        onCheckedChange={(checked) => item.toggleVisibility(checked)}
                      >
                        {String(item.columnDef.header)}
                        <Menu.CheckboxItemIndicator className="bui-menu-item-indicator">
                          <Check />
                        </Menu.CheckboxItemIndicator>
                      </Menu.CheckboxItem>
                    ))}
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          )}
        </div>
      )}

      <div className="bui-table-box" role="region" aria-labelledby={id} tabIndex={0}>
        <table className="bui-table">
          <caption className="bui-table-caption" id={id}>Invoices</caption>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {expand && <th scope="col" data-fit=""><span className="bui-table-hidden">Details</span></th>}
                {select && (
                  <th scope="col" data-fit="">
                    <SelectBox
                      label="Select all invoices"
                      checked={table.getIsAllRowsSelected()}
                      indeterminate={table.getIsSomeRowsSelected()}
                      onChange={(checked) => table.toggleAllRowsSelected(checked)}
                    />
                  </th>
                )}
                {group.headers.map((header) => {
                  const order = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      data-align={header.column.id === "amount" ? "end" : undefined}
                      aria-sort={order ? (order === "asc" ? "ascending" : "descending") : undefined}
                    >
                      {sort ? (
                        <button type="button" className="bui-table-sort" data-sorted={order || undefined} onClick={header.column.getToggleSortingHandler()}>
                          <table.FlexRender header={header} />
                          <SortIcon />
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
                {actions && <th scope="col" data-fit=""><span className="bui-table-hidden">Actions</span></th>}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <React.Fragment key={row.id}>
                <tr data-selected={row.getIsSelected() || undefined}>
                  {expand && (
                    <td data-fit="">
                      <button
                        type="button"
                        className="bui-table-icon"
                        aria-expanded={row.getIsExpanded()}
                        aria-label={`Details of ${row.id}`}
                        onClick={() => row.toggleExpanded()}
                      >
                        <Chevron />
                      </button>
                    </td>
                  )}
                  {select && (
                    <td data-fit="">
                      <SelectBox label={`Select ${row.id}`} checked={row.getIsSelected()} onChange={(checked) => row.toggleSelected(checked)} />
                    </td>
                  )}
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} data-align={cell.column.id === "amount" ? "end" : undefined}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                  {actions && (
                    <td data-fit="">
                      <Menu.Root>
                        <Menu.Trigger className="bui-table-icon" aria-label={`Actions for ${row.id}`}>⋯</Menu.Trigger>
                        <Menu.Portal>
                          <Menu.Positioner className="bui-positioner" sideOffset={4} align="end">
                            <Menu.Popup className="bui-menu-popup">
                              <Menu.Item className="bui-menu-item">Download</Menu.Item>
                              <Menu.Item className="bui-menu-item">Send again</Menu.Item>
                              <Menu.Item className="bui-menu-item" data-tone="danger">Delete</Menu.Item>
                            </Menu.Popup>
                          </Menu.Positioner>
                        </Menu.Portal>
                      </Menu.Root>
                    </td>
                  )}
                </tr>
                {row.getIsExpanded() && (
                  <tr>
                    <td className="bui-table-detail" colSpan={span}>{row.original.client} has 30 days to pay {row.id}.</td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="bui-table-empty" colSpan={span}>No invoice matches your search.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(search || select || pageSize < invoices.length) && (
        <div className="bui-table-bar">
          <span className="bui-table-status" role="status">
            {select ? `${picked} of ${found} selected` : `${found} invoices`}
          </span>
          {pageSize < invoices.length && (
            <>
              {/* Focusable when disabled, so the button in use keeps focus on the first and last page. */}
              <Button className="bui-button" data-variant="outline" disabled={!table.getCanPreviousPage()} focusableWhenDisabled onClick={() => table.previousPage()}>
                Previous
              </Button>
              <span className="bui-table-status">
                Page {table.state.pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
              </span>
              <Button className="bui-button" data-variant="outline" disabled={!table.getCanNextPage()} focusableWhenDisabled onClick={() => table.nextPage()}>
                Next
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export const Sortable = () => <DataTable sort />;

export const Searchable = () => <DataTable search />;

export const SelectableRows = () => <DataTable select />;

export const RowActions = () => <DataTable actions />;

export const ExpandableRows = () => <DataTable expand />;

export const ColumnVisibility = () => <DataTable toggleColumns />;

export const Pagination = () => <DataTable pageSize={3} />;

export const Everything = () => <DataTable sort search select actions expand toggleColumns pageSize={4} />;

type SelectBoxProps = { label: string; checked: boolean; indeterminate?: boolean; onChange: (checked: boolean) => void };

function SelectBox({ label, checked, indeterminate = false, onChange }: SelectBoxProps) {
  return (
    <Checkbox.Root className="bui-checkbox" aria-label={label} checked={checked} indeterminate={indeterminate && !checked} onCheckedChange={(value) => onChange(value)}>
      <Checkbox.Indicator className="bui-checkbox-indicator">
        {indeterminate && !checked ? <Check path="M4 8h8" /> : <Check />}
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}

function Check({ path = "m3.5 8.5 3 3 6-7" }: { path?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m6 4 4 4-4 4" />
    </svg>
  );
}

function SortIcon() {
  return (
    <svg className="bui-table-sort-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path data-part="up" d="m5 6.5 3-3 3 3" />
      <path data-part="down" d="m5 9.5 3 3 3-3" />
    </svg>
  );
}
