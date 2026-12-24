import type {
  ColumnFiltersState,
  ColumnOrderState,
  ColumnPinningState,
  ColumnVisibilityState as VisibilityState,
  ExpandedState,
  PaginationState,
  RowSelectionState,
  SortingState,
} from '@tanstack/table-core';
import type { DataTableRow } from './data-table.js';

/** Fired when the user changes the sort. */
export class SortChangeEvent extends Event {
  readonly sorting: SortingState;
  constructor(sorting: SortingState) {
    super('sort-change', { bubbles: false, composed: false, cancelable: false });
    this.sorting = sorting;
  }
}

/** Fired when the columns shown, their order or their pinning change. */
export class ColumnChangeEvent extends Event {
  readonly columnVisibility: VisibilityState;
  readonly columnOrder: ColumnOrderState;
  readonly columnPinning: ColumnPinningState;
  constructor(columns: {
    columnVisibility: VisibilityState;
    columnOrder: ColumnOrderState;
    columnPinning: ColumnPinningState;
  }) {
    super('column-change', { bubbles: false, composed: false, cancelable: false });
    this.columnVisibility = columns.columnVisibility;
    this.columnOrder = columns.columnOrder;
    this.columnPinning = columns.columnPinning;
  }
}

/** Fired when rows expand or collapse. */
export class ExpandChangeEvent extends Event {
  readonly expanded: ExpandedState;
  constructor(expanded: ExpandedState) {
    super('expand-change', { bubbles: false, composed: false, cancelable: false });
    this.expanded = expanded;
  }
}

/** Fired when the page or the page size changes. */
export class PageChangeEvent extends Event {
  readonly pagination: PaginationState;
  constructor(pagination: PaginationState) {
    super('page-change', { bubbles: false, composed: false, cancelable: false });
    this.pagination = pagination;
  }
}

/**
 * Fired when the selected rows change. Shares its name with `l-tree`'s
 * `selection-change`, so it is typed on the element rather than globally.
 */
export class RowSelectionChangeEvent extends Event {
  readonly rowSelection: RowSelectionState;
  constructor(rowSelection: RowSelectionState) {
    super('selection-change', { bubbles: false, composed: false, cancelable: false });
    this.rowSelection = rowSelection;
  }
}

/** Fired when the column filters or the search change. */
export class FilterChangeEvent extends Event {
  readonly columnFilters: ColumnFiltersState;
  readonly globalFilter: string;
  constructor(columnFilters: ColumnFiltersState, globalFilter: string) {
    super('filter-change', { bubbles: false, composed: false, cancelable: false });
    this.columnFilters = columnFilters;
    this.globalFilter = globalFilter;
  }
}

/** Fired when `dataSource` rejects. */
export class DataErrorEvent extends Event {
  readonly error: unknown;
  constructor(error: unknown) {
    super('data-error', { bubbles: false, composed: false, cancelable: false });
    this.error = error;
  }
}

/** Fired when the rows on screen change: other rows, the same rows in another order, or new records (`data` replaced). */
export class RowsChangeEvent extends Event {
  readonly rows: readonly DataTableRow[];
  constructor(rows: readonly DataTableRow[]) {
    super('rows-change', { bubbles: false, composed: false, cancelable: false });
    this.rows = rows;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'sort-change': SortChangeEvent;
    'column-change': ColumnChangeEvent;
    'expand-change': ExpandChangeEvent;
    'page-change': PageChangeEvent;
    'rows-change': RowsChangeEvent;
    'filter-change': FilterChangeEvent;
    'data-error': DataErrorEvent;
  }
}
