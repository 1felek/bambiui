"use client";
import * as React from "react";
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
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Input } from "../input";
import { Menu, MenuCheckboxItem, MenuItem, MenuPopup, MenuTrigger } from "../menu";
import {
  Table, TableBar, TableDetail, TableEmpty, TableHidden, TableIconButton, TableLayout, TableSkeleton, TableSort, TableStatus, type TableProps,
} from "../table";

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

type PlainProps = { rows?: Invoice[]; footer?: boolean } & Partial<TableProps>;

const Plain = ({ rows = invoices.slice(0, 4), caption = "Latest invoices", footer, ...props }: PlainProps) => (
  <Table caption={caption} {...props}>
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
          <TableEmpty colSpan={4}>No invoices yet.</TableEmpty>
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
  </Table>
);

export const Default = () => <Plain />;

export const Striped = () => <Plain striped />;

export const Compact = () => <Plain density="compact" />;

export const ColumnLines = () => <Plain lines="both" />;

export const CaptionAndTotal = () => <Plain caption="Invoices from December" footer />;

export const StickyHeader = () => <Plain rows={invoices} box={{ style: { maxHeight: 190 } }} sticky="header" />;

export const PinnedFirstColumn = () => <Plain sticky="column" style={{ minWidth: 760 }} />;

export const Empty = () => <Plain rows={[]} />;

export const Loading = () => (
  <Table caption="Loading invoices" box={{ "aria-busy": true }}>
    <tbody>
      {[0, 1, 2].map((row) => (
        <tr key={row}>
          {[0, 1, 2].map((cell) => (
            <td key={cell}><TableSkeleton /></td>
          ))}
        </tr>
      ))}
    </tbody>
  </Table>
);

/* ---------- data table: TanStack Table keeps the state ---------- */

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
    <TableLayout>
      {(search || toggleColumns) && (
        <TableBar>
          {search && (
            <Input className="bui-table-search" placeholder="Search invoices" aria-label="Search invoices" onValueChange={(value) => table.setGlobalFilter(value)} />
          )}
          {toggleColumns && (
            <Menu>
              <MenuTrigger render={<Button variant="outline" />}>Columns</MenuTrigger>
              <MenuPopup align="end">
                {table.getAllLeafColumns().slice(1).map((item) => (
                  <MenuCheckboxItem key={item.id} checked={item.getIsVisible()} onCheckedChange={(checked) => item.toggleVisibility(checked)}>
                    {String(item.columnDef.header)}
                  </MenuCheckboxItem>
                ))}
              </MenuPopup>
            </Menu>
          )}
        </TableBar>
      )}

      <Table caption="Invoices">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {expand && <th scope="col" data-fit=""><TableHidden>Details</TableHidden></th>}
              {select && (
                <th scope="col" data-fit="">
                  <Checkbox
                    aria-label="Select all invoices"
                    checked={table.getIsAllRowsSelected()}
                    indeterminate={table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()}
                    onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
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
                      <TableSort sorted={order} onClick={header.column.getToggleSortingHandler()}>
                        <table.FlexRender header={header} />
                      </TableSort>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                );
              })}
              {actions && <th scope="col" data-fit=""><TableHidden>Actions</TableHidden></th>}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.map((row) => (
            <React.Fragment key={row.id}>
              <tr data-selected={row.getIsSelected() || undefined}>
                {expand && (
                  <td data-fit="">
                    <TableIconButton aria-expanded={row.getIsExpanded()} aria-label={`Details of ${row.id}`} onClick={() => row.toggleExpanded()}>
                      <Chevron />
                    </TableIconButton>
                  </td>
                )}
                {select && (
                  <td data-fit="">
                    <Checkbox aria-label={`Select ${row.id}`} checked={row.getIsSelected()} onCheckedChange={(checked) => row.toggleSelected(checked)} />
                  </td>
                )}
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} data-align={cell.column.id === "amount" ? "end" : undefined}>
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
                {actions && (
                  <td data-fit="">
                    <Menu>
                      <MenuTrigger render={<TableIconButton aria-label={`Actions for ${row.id}`} />}>⋯</MenuTrigger>
                      <MenuPopup sideOffset={4} align="end">
                        <MenuItem>Download</MenuItem>
                        <MenuItem>Send again</MenuItem>
                        <MenuItem tone="danger">Delete</MenuItem>
                      </MenuPopup>
                    </Menu>
                  </td>
                )}
              </tr>
              {row.getIsExpanded() && (
                <tr>
                  <TableDetail colSpan={span}>{row.original.client} has 30 days to pay {row.id}.</TableDetail>
                </tr>
              )}
            </React.Fragment>
          ))}
          {rows.length === 0 && (
            <tr>
              <TableEmpty colSpan={span}>No invoice matches your search.</TableEmpty>
            </tr>
          )}
        </tbody>
      </Table>

      {(search || select || pageSize < invoices.length) && (
        <TableBar>
          <TableStatus role="status">
            {select ? `${picked} of ${found} selected` : `${found} invoices`}
          </TableStatus>
          {pageSize < invoices.length && (
            <>
              {/* Focusable when disabled, so the button in use keeps focus on the first and last page. */}
              <Button variant="outline" disabled={!table.getCanPreviousPage()} focusableWhenDisabled onClick={() => table.previousPage()}>
                Previous
              </Button>
              <TableStatus>
                Page {table.state.pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
              </TableStatus>
              <Button variant="outline" disabled={!table.getCanNextPage()} focusableWhenDisabled onClick={() => table.nextPage()}>
                Next
              </Button>
            </>
          )}
        </TableBar>
      )}
    </TableLayout>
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

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m6 4 4 4-4 4" />
    </svg>
  );
}
