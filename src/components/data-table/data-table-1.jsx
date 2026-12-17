import React, { useEffect, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Skeleton } from "../ui/skeleton";
import { Checkbox } from "../ui/checkbox";

const SortIcon = ({ column }) => {
  const sorted = column.getIsSorted();
  const index = column.getSortIndex();
  const multi = column.getCanMultiSort() && index > 0;
  if (sorted)
    return (
      <span className="ml-1.5 inline-flex items-center">
        {sorted === "asc" ? (
          <ArrowUp className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <ArrowDown className="h-3.5 w-3.5 shrink-0" />
        )}
        {multi && <span className="text-[9px] ml-0.5">{index + 1}</span>}
      </span>
    );
  return <ArrowUpDown className="ml-1.5 h-3.5 w-3.5 shrink-0 opacity-0 group-hover:opacity-50 transition-opacity" />;
};

const EmptyState = ({ message = "No results found", description }) => (
  <tr>
    <td colSpan={9999}>
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Inbox className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">{message}</p>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
    </td>
  </tr>
);

const SkeletonRows = ({ columns, rows = 8 }) =>
  Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-b border-border/40">
      {columns.map((col, j) => (
        <td key={j} className="px-3 py-2.5">
          <Skeleton className={cn("h-4 rounded", j === 0 ? "w-8" : j === 1 ? "w-36" : "w-24")} />
        </td>
      ))}
    </tr>
  ));

const PAGE_SIZE_STORAGE_KEY = "taskTemplatePageSize";
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100, 200];
const MAX_CUSTOM_PAGE_SIZE = 1000;

const readStoredSize = (key) => {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
};
const storeSize = (key, size) => {
  try {
    localStorage.setItem(key, String(size));
  } catch {
    /* storage unavailable */
  }
};

/**
 * Generic table. Every prop added after the first version is optional, so
 * existing pages behave exactly as before.
 *
 * Controlled mode (all optional, pass a value + its change handler):
 *   sorting / onSortingChange
 *   rowSelection / onRowSelectionChange   (selection is then NOT pruned here;
 *                                          the parent decides what to keep)
 *   pagination / onPaginationChange
 *   columnVisibility / onColumnVisibilityChange
 *
 * Other options:
 *   pageSizeOptions       e.g. [10, 20, 50, 100]
 *   allowCustomPageSize   adds a "Custom…" entry to the rows-per-page menu
 *   pageSizeStorageKey    localStorage key for the remembered page size
 *   hideSelectionBar      hide the built-in "N rows selected" bar
 *   selectAllAcrossPages  header checkbox selects every (filtered) row on all
 *                         pages instead of only the current page
 *   tableRef              receives the tanstack table instance
 */
export function DataTable({
  columns,
  data,
  loading = false,
  globalFilter,
  onGlobalFilterChange,
  enableRowSelection = true,
  onRowSelectionChange,
  pageSize = 25,
  emptyMessage = "No results found",
  emptyDescription,
  getRowId,
  // ── optional additions ──
  sorting: sortingProp,
  onSortingChange,
  rowSelection: rowSelectionProp,
  pagination: paginationProp,
  onPaginationChange,
  columnVisibility: columnVisibilityProp,
  onColumnVisibilityChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  allowCustomPageSize = false,
  pageSizeStorageKey = PAGE_SIZE_STORAGE_KEY,
  hideSelectionBar = false,
  selectAllAcrossPages = false,
  tableRef,
}) {
  const [sortingState, setSortingState] = useState([]);
  const [rowSelectionState, setRowSelectionState] = useState({});
  const [columnVisibilityState, setColumnVisibilityState] = useState({});
  const [paginationState, setPaginationState] = useState(() => ({
    pageIndex: 0,
    pageSize: readStoredSize(pageSizeStorageKey) || pageSize || 25,
  }));

  const sortingControlled = sortingProp !== undefined;
  const selectionControlled = rowSelectionProp !== undefined;
  const paginationControlled = paginationProp !== undefined;
  const visibilityControlled = columnVisibilityProp !== undefined;

  const sorting = sortingControlled ? sortingProp : sortingState;
  const rowSelection = selectionControlled ? rowSelectionProp : rowSelectionState;
  const pagination = paginationControlled ? paginationProp : paginationState;
  const columnVisibility = visibilityControlled ? columnVisibilityProp : columnVisibilityState;

  const resolve = (updater, old) => (typeof updater === "function" ? updater(old) : updater);

  const handleSortingChange = (updater) => {
    const next = resolve(updater, sorting);
    if (!sortingControlled) setSortingState(next);
    onSortingChange?.(next);
  };

  const handleRowSelectionChange = (updater) => {
    const next = resolve(updater, rowSelection);
    if (!selectionControlled) setRowSelectionState(next);
    onRowSelectionChange?.(next);
  };

  const handlePaginationChange = (updater) => {
    const next = resolve(updater, pagination);
    if (next.pageSize !== pagination.pageSize) storeSize(pageSizeStorageKey, next.pageSize);
    if (!paginationControlled) setPaginationState(next);
    onPaginationChange?.(next);
  };

  const handleColumnVisibilityChange = (updater) => {
    const next = resolve(updater, columnVisibility);
    if (!visibilityControlled) setColumnVisibilityState(next);
    onColumnVisibilityChange?.(next);
  };

  const selectionColumn = {
    id: "select",
    header: ({ table }) =>
      selectAllAcrossPages ? (
        <Checkbox
          checked={
            table.getIsAllRowsSelected() ||
            (table.getIsSomeRowsSelected() && "indeterminate")
          }
          onCheckedChange={(val) => table.toggleAllRowsSelected(!!val)}
          aria-label="Select all rows"
          className="translate-y-px"
        />
      ) : (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(val) => table.toggleAllPageRowsSelected(!!val)}
          aria-label="Select all on this page"
          className="translate-y-px"
        />
      ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(val) => row.toggleSelected(!!val)}
        aria-label="Select row"
        className="translate-y-px"
        onClick={(e) => e.stopPropagation()}
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 40,
  };

  const tableColumns = enableRowSelection
    ? [selectionColumn, ...columns]
    : columns;

  const table = useReactTable({
    data,
    columns: tableColumns,
    state: {
      sorting,
      rowSelection,
      columnVisibility,
      globalFilter,
      pagination,
    },
    getRowId,
    enableRowSelection,
    onSortingChange: handleSortingChange,
    onRowSelectionChange: handleRowSelectionChange,
    onColumnVisibilityChange: handleColumnVisibilityChange,
    onGlobalFilterChange,
    onPaginationChange: handlePaginationChange,
    // When the parent owns pagination it also decides when to go back to page 1.
    autoResetPageIndex: paginationControlled ? false : undefined,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: "includesString",
  });

  if (tableRef) tableRef.current = table;

  // Drop selection entries whose row is no longer in the data (uncontrolled
  // mode only). Without this, deleting a selected row leaves its key behind.
  // In controlled mode the parent prunes, because "not in data" may just mean
  // "hidden by a filter", and those selections must survive.
  const coreRowIds = table.getCoreRowModel().rows.map((row) => row.id);
  useEffect(() => {
    if (selectionControlled) return;
    const valid = new Set(coreRowIds);
    const stale = Object.keys(rowSelection).filter((key) => !valid.has(key));
    if (stale.length === 0) return;

    setRowSelectionState((prev) => {
      const next = { ...prev };
      stale.forEach((key) => delete next[key]);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coreRowIds.join("|"), selectionControlled]);

  // Keep the page in range when the data shrinks (e.g. after filtering).
  const pageCount = table.getPageCount();
  useEffect(() => {
    if (pagination.pageIndex > 0 && pagination.pageIndex > pageCount - 1) {
      handlePaginationChange({ ...pagination, pageIndex: Math.max(0, pageCount - 1) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageCount, pagination.pageIndex]);

  // ── rows-per-page (with optional custom size) ──
  const isPresetSize = pageSizeOptions.includes(pagination.pageSize);
  const [customMode, setCustomMode] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const showCustomInput = allowCustomPageSize && (customMode || !isPresetSize);

  const applyCustomSize = () => {
    const n = Math.floor(Number(customValue));
    if (!Number.isFinite(n) || n < 1) {
      setCustomValue(String(pagination.pageSize));
      return;
    }
    const size = Math.min(MAX_CUSTOM_PAGE_SIZE, n);
    setCustomValue(String(size));
    handlePaginationChange({ pageIndex: 0, pageSize: size });
  };

  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length;
  const filteredTotal = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize: currentSize } = pagination;

  return (
    <div className="flex flex-col gap-0 rounded-xl border border-border/60 bg-background overflow-hidden shadow-sm">
      {/* Selection bar */}
      {enableRowSelection && !hideSelectionBar && selectedCount > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-primary/5 border-b border-border/40 text-xs font-medium text-primary">
          <span>{selectedCount} row{selectedCount > 1 ? "s" : ""} selected</span>
          <button
            onClick={() => table.resetRowSelection()}
            className="ml-auto text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border/40 bg-muted/30">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const colSize = header.column.columnDef.size;
                  const isCompact = colSize !== undefined && colSize <= 100;
                  return (
                    <th
                      key={header.id}
                      style={isCompact ? { width: colSize, minWidth: colSize } : undefined}
                      title={canSort ? "Click to sort · Shift+click to sort by more than one column" : undefined}
                      className={cn(
                        "px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground select-none whitespace-nowrap",
                        header.column.columnDef.meta?.align === "right" ? "text-right" : "text-left",
                        canSort && "group cursor-pointer hover:text-foreground transition-colors"
                      )}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                    >
                      {header.isPlaceholder ? null : (
                        <div className={cn(
                          "flex items-center",
                          header.column.columnDef.meta?.align === "right" && "justify-end"
                        )}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {canSort && <SortIcon column={header.column} />}
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-border/30">
            {loading ? (
              <SkeletonRows columns={tableColumns} />
            ) : table.getRowModel().rows.length === 0 ? (
              <EmptyState message={emptyMessage} description={emptyDescription} />
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  data-selected={row.getIsSelected()}
                  className={cn(
                    "group transition-colors duration-100",
                    "hover:bg-muted/40",
                    row.getIsSelected() && "bg-primary/5 hover:bg-primary/8"
                  )}
                >
                  {row.getVisibleCells().map((cell) => {
                    const colSize = cell.column.columnDef.size;
                    const isCompact = colSize !== undefined && colSize <= 100;
                    return (
                      <td
                        key={cell.id}
                        style={isCompact ? { width: colSize, minWidth: colSize } : undefined}
                        className={cn(
                          "px-3 py-2.5 align-middle",
                          isCompact && "whitespace-nowrap",
                          cell.column.columnDef.meta?.align === "right" && "text-right"
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between flex-wrap gap-2 px-4 py-2.5 border-t border-border/40 bg-muted/20">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Rows per page</span>
          <select
            value={showCustomInput ? "custom" : currentSize}
            onChange={(e) => {
              if (e.target.value === "custom") {
                setCustomMode(true);
                setCustomValue(String(currentSize));
                return;
              }
              setCustomMode(false);
              const size = Number(e.target.value);
              handlePaginationChange({ pageIndex: 0, pageSize: size });
            }}
            className="border border-border rounded-md px-2 py-1 bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {pageSizeOptions.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
            {allowCustomPageSize && <option value="custom">Custom…</option>}
          </select>
          {showCustomInput && (
            <input
              type="number"
              min={1}
              max={MAX_CUSTOM_PAGE_SIZE}
              value={customValue === "" && !customMode ? currentSize : customValue}
              onChange={(e) => setCustomValue(e.target.value)}
              onBlur={applyCustomSize}
              onKeyDown={(e) => e.key === "Enter" && applyCustomSize()}
              aria-label="Custom rows per page"
              title={`1 – ${MAX_CUSTOM_PAGE_SIZE}. Press Enter to apply.`}
              className="w-16 border border-border rounded-md px-2 py-1 bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          )}
        </div>

        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="mr-2">
            {filteredTotal === 0
              ? "0 results"
              : `${pageIndex * currentSize + 1}–${Math.min(
                  (pageIndex + 1) * currentSize,
                  filteredTotal
                )} of ${filteredTotal}`}
          </span>
          <button
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            className="p-1 rounded-md hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="p-1 rounded-md hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-1 font-medium text-foreground">
            {pageIndex + 1} / {pageCount || 1}
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="p-1 rounded-md hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => table.setPageIndex(pageCount - 1)}
            disabled={!table.getCanNextPage()}
            className="p-1 rounded-md hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronsRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export { useReactTable };
