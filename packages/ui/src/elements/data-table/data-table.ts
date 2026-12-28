import { html, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit';
import { html as staticHtml } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { live } from 'lit/directives/live.js';
import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnVisibilityFeature,
  constructTable,
  createExpandedRowModel,
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equals,
  filterFn_equalsString,
  filterFn_inNumberRange,
  functionalUpdate,
  globalFilteringFeature,
  metaHelper,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_basic,
  sortFn_datetime,
  tableFeatures,
  type Cell,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnOrderState,
  type ColumnPinningState,
  type ExpandedState,
  type Header,
  type PaginationState,
  type Row,
  type RowSelectionState,
  type SortingState,
  type Table,
  type Updater,
  type ColumnVisibilityState as VisibilityState,
  type RowData,
} from '@tanstack/table-core';
import { storeReactivityBindings } from '@tanstack/table-core/store-reactivity-bindings';
import { LuxenElement } from '../../shared/luxen-element.js';
import { cls } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import { LocalizeController } from '../../shared/localize.js';
import { MoveAnimation, focusInPlace } from '../../shared/move-animation.js';
import { HasSlotController } from '../../shared/controllers/has-slot-controller.js';
import hostStyles from '../../shared/styles/host.styles.js';
import tableStyles from '../../shared/styles/table-core.styles.js';
import buttonStyles from '../../shared/styles/button-core.styles.js';
import checkboxStyles from '../../shared/styles/checkbox-appearance.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import rawStyles from './data-table.shadow.css?inline';
import '../popover/index.js';
import '../dropdown/index.js';
import '../dropdown-item/index.js';
import type { DropdownSelectEvent } from '../dropdown/dropdown.js';
import {
  SortChangeEvent,
  ColumnChangeEvent,
  ExpandChangeEvent,
  PageChangeEvent,
  RowSelectionChangeEvent,
  FilterChangeEvent,
  DataErrorEvent,
  RowsChangeEvent,
} from './events.js';
export {
  SortChangeEvent,
  ColumnChangeEvent,
  ExpandChangeEvent,
  PageChangeEvent,
  RowSelectionChangeEvent,
  FilterChangeEvent,
  DataErrorEvent,
  RowsChangeEvent,
} from './events.js';

const styles = unsafeCSS(rawStyles);

/** Luxen's own keys on a column's `meta`. */
export interface DataTableColumnMeta {
  /** Aligns the column. Use `end` for figures. */
  align?: 'start' | 'center' | 'end';
  /** The column's cells head their row (`<th scope="row">`): the value that identifies a record. */
  rowHeader?: boolean;
  /** Name of the column in the column manager and in announcements, when `header` is not a string. */
  label?: string;
  /** Hidden until the user shows it (or `columnVisibility` says otherwise). */
  hidden?: boolean;
  /** Pinned to the start or end edge until `columnPinning` says otherwise. */
  pinned?: 'start' | 'end';
  /** Width of the column (any CSS length). */
  width?: string;
  /**
   * A filter control in the column header: `text` (contains), `select` (one of
   * the column's values, picked from a list) or `range` (between a minimum and a
   * maximum number).
   */
  filter?: 'text' | 'select' | 'range';
  /** Choices of a `select` filter. Defaults to the column's distinct values (not available with `dataSource`). */
  filterOptions?: string[];
}

/** What `dataSource` receives: the table's state, and a signal aborted when a newer request replaces this one. */
export interface DataTableRequest {
  sorting: SortingState;
  columnFilters: ColumnFiltersState;
  globalFilter: string;
  pagination: PaginationState;
  signal: AbortSignal;
}

/** What `dataSource` resolves to: one page of records, and how many records match in all. */
export interface DataTableResponse<TData> {
  rows: TData[];
  total: number;
}

/** Text to compare in a search: lower case, accents dropped, so "societe" finds "Société". */
function fold(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Keeps the rows whose value contains the text, whatever the case and the accents. */
function includesText(
  row: { getValue: (id: string) => unknown },
  id: string,
  text: unknown,
): boolean {
  return fold(row.getValue(id)).includes(text as string);
}
includesText.resolveFilterValue = fold;
includesText.autoRemove = (value: unknown) => value === undefined || value === null || value === '';

/** A copy of a sort or of filters, which the page may change in place. */
function copyQuery<T extends { id: string }>(query: readonly T[]): T[] {
  return query.map((item) => {
    const copy = { ...item } as T & { value?: unknown };
    if (Array.isArray(copy.value)) copy.value = [...copy.value];
    return copy;
  });
}

/** Whether two sorts, or two lists of filters, ask for the same rows. */
function sameQuery(a: readonly object[] | undefined, b: readonly object[]): boolean {
  const same = (x: unknown, y: unknown): boolean => {
    if (Array.isArray(x) && Array.isArray(y)) {
      return x.length === y.length && x.every((item, i) => same(item, y[i]));
    }
    return Object.is(x, y) || (x instanceof Date && y instanceof Date && +x === +y);
  };
  return (
    a?.length === b.length &&
    a.every((item, i) => {
      const [x, y] = [item, b[i]] as Record<string, unknown>[];
      return [...new Set([...Object.keys(x), ...Object.keys(y)])].every((k) => same(x[k], y[k]));
    })
  );
}

/** The collator of each table: the order of its page's language, where "É" sorts with "E". */
const collators = new WeakMap<object, Intl.Collator>();

function collatorFor(lang: string): Intl.Collator {
  try {
    return new Intl.Collator(lang, { numeric: true });
  } catch {
    // Not a language tag.
    return new Intl.Collator(undefined, { numeric: true });
  }
}

type SortableRow = { getValue: (id: string) => unknown };

/** Sorts text the way the page's language does, digits by their value ("Lot 2" before "Lot 10"). */
function sortText(a: SortableRow, b: SortableRow, id: string): number {
  const collator = collators.get((a as SortableRow & { table: object }).table);
  const x = String(a.getValue(id) ?? '');
  const y = String(b.getValue(id) ?? '');
  return collator ? collator.compare(x, y) : x.localeCompare(y);
}

/**
 * The table-core features the element registers. Exported as a type so a
 * consumer can type its columns with table-core's own helpers:
 * `createColumnHelper<DataTableFeatures, Product>()`.
 */
const features = tableFeatures({
  coreReactivityFeature: storeReactivityBindings(),
  columnMeta: metaHelper<DataTableColumnMeta>(),
  columnVisibilityFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: {
    equals: filterFn_equals,
    equalsString: filterFn_equalsString,
    includesString: includesText,
    inNumberRange: filterFn_inNumberRange,
  },
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  facetedMinMaxValues: createFacetedMinMaxValues(),
  rowSelectionFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortText,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortText,
  },
  rowExpandingFeature,
  expandedRowModel: createExpandedRowModel(),
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

export type DataTableFeatures = typeof features;
// oxlint-disable-next-line typescript/no-explicit-any -- a column's value type varies per column.
export type DataTableColumn<TData extends RowData = any> = ColumnDef<DataTableFeatures, TData, any>;
// oxlint-disable-next-line typescript/no-explicit-any -- rows are the consumer's records.
export type DataTableRow<TData extends RowData = any> = Row<DataTableFeatures, TData>;

export type {
  ColumnFiltersState,
  ColumnOrderState,
  ColumnPinningState,
  ExpandedState,
  PaginationState,
  RowSelectionState,
  SortingState,
  VisibilityState,
};

type AnyColumnDef = DataTableColumn & { columns?: AnyColumnDef[]; accessorKey?: unknown };

/** Leaf column definitions, depth first: the ones that get cells. */
function leafDefs(columns: readonly AnyColumnDef[]): AnyColumnDef[] {
  return columns.flatMap((def) => (def.columns?.length ? leafDefs(def.columns) : [def]));
}

const FILTER_FNS = { text: 'includesString', range: 'inNumberRange' } as const;

/** A `select` filter keeps the rows whose value is one of the picked ones. */
function inSet(row: { getValue: (id: string) => unknown }, id: string, picked: unknown) {
  return Array.isArray(picked) && picked.map(String).includes(String(row.getValue(id)));
}
inSet.autoRemove = (value: unknown) => !Array.isArray(value) || value.length === 0;

/** Columns with a filter function matching their `meta.filter`, unless they set their own. */
function withFilterFns(columns: readonly AnyColumnDef[]): AnyColumnDef[] {
  return columns.map((def) => {
    if (def.columns?.length) return { ...def, columns: withFilterFns(def.columns) };
    const filter = def.meta?.filter;
    if (!filter || 'filterFn' in def) return def;
    return { ...def, filterFn: filter === 'select' ? inSet : FILTER_FNS[filter] } as AnyColumnDef;
  });
}

/**
 * A column's id, derived the way TanStack derives it (`constructColumn`): its
 * `id`, else its `accessorKey` with dots as underscores, else a string `header`.
 */
function defId(def: AnyColumnDef): string {
  if (def.id !== undefined) return def.id;
  if (typeof def.accessorKey === 'string') return def.accessorKey.split('.').join('_');
  return typeof def.header === 'string' ? def.header : '';
}

/**
 * A row id as a DOM id: one token, with no whitespace. `aria-labelledby` splits
 * on spaces, and ids built from a row's place among its siblings collide
 * across parents.
 */
function domId(prefix: string, rowId: string): string {
  return `${prefix}-${encodeURIComponent(rowId)}`;
}

const STORAGE_VERSION = 1;

export type DataTablePager = 'pages' | 'show-more' | 'none';
export type DataTableSelection = 'single' | 'multiple' | 'none';

/**
 * @summary Shows records in a table that users can sort, filter and select.
 *
 * Data tables render records in a native table and add sorting, filtering, selection, column management, sub-rows and paging, on TanStack Table.
 *
 * The element draws a native `<table>` in its shadow root, styled like `.l-table`.
 * Records come from `data` and columns from `columns` (TanStack `ColumnDef`, with
 * luxen keys on `meta`); TanStack Table (`@tanstack/table-core`) sorts, orders,
 * pins, expands and pages them. Every cell shows its value as text unless a
 * `cell:<columnId>:<rowId>` child replaces it — the way a framework puts its
 * own components in cells: render those children for `visibleRows` only.
 *
 * @slot caption - Visible caption that names the table. Without it, name the table with `label`.
 * @slot toolbar - Controls above the table (search, actions). The column manager button joins them.
 * @slot header:<columnId> - Content of a column header, in place of the column's `header`.
 * @slot cell:<columnId>:<rowId> - Content of one cell, in place of its value. Render it for the rows in `visibleRows` only.
 * @slot footer:<columnId> - Content of a cell of the totals row, in place of the column's `footer`.
 * @slot row-detail:<rowId> - Content of the detail row under an expanded row, with `row-detail`.
 * @slot empty - Shown in place of the rows when `data` is empty. Defaults to "No data".
 * @slot no-results - Shown in place of the rows when the filters or the search match none. Defaults to "No results".
 * @slot error - Shown in place of the rows when `dataSource` rejects. Defaults to a message and a button that loads again.
 * @slot loading - Shown in place of the rows while `loading` with no data. Defaults to placeholder rows.
 *
 * @csspart toolbar - The bar above the table that holds the `toolbar` slot and the column manager button.
 * @csspart scroller - The scroll container around the table.
 * @csspart table - The native `<table>`.
 * @csspart header-cell - A column header (`<th scope="col">`). Also named `sorted` while its column sorts the rows: `::part(header-cell sorted)`.
 * @csspart sort-button - The button in a sortable column header. Also named `sorted` while it sorts the rows.
 * @csspart row - A body row. Also named `sub-row` below its parent, and `selected` and `current` in those states: `::part(row selected)`. Takes the names `rowPart` returns.
 * @csspart cell - A body cell, row headers included. Takes the names `rowPart` returns for its row: `::part(cell archived)`.
 * @csspart footer-cell - A cell of the totals row, shown once a column sets a `footer`.
 * @csspart footer - The bar under the table that holds the pager or the show more button.
 * @csspart search - The search field, with `with-search`.
 *
 * @cssproperty [--max-height=none] - Maximum height of the scroller. Set it (or a height on the element) for the header to stick while the rows scroll.
 * @cssproperty [--row-height=calc(var(--l-size-control-md) + 2 * var(--l-spacing-1))] - Minimum row height; content taller than it grows the row.
 * @cssproperty [--background-color=var(--l-color-bg-surface)] - Background of the rows, repeated by pinned columns.
 * @cssproperty [--divider-color=var(--l-color-divider)] - Rules between rows.
 * @cssproperty [--border-color=var(--l-color-border)] - Border around the table and rule under the header.
 * @cssproperty [--border-radius=var(--l-radius-lg)] - Corner radius of the frame.
 * @cssproperty [--header-background-color=var(--l-color-bg-fill-neutral-soft)] - Fill of the header row.
 * @cssproperty [--header-text-color=var(--l-color-text-secondary)] - Text color of the column titles.
 * @cssproperty [--row-background-color-hover=var(--l-color-bg-state-hover)] - Tint of the row under the pointer.
 * @cssproperty [--row-stripe-color] - Tint of every other row. Unset, the rows stay plain; detail rows are left out of the count.
 * @cssproperty [--sub-row-indent=1rem] - Indent per level of sub-rows. At `0px`, a sub-row's content lines up with its parent's.
 * @cssproperty [--sub-row-background-color=var(--l-color-bg-fill-neutral-soft)] - Background of sub-rows, a level below their parent.
 *
 * @event sort-change - Fired when the sort changes. Not cancelable. Properties: `sorting: SortingState`.
 * @event column-change - Fired when the columns shown, their order or their pinning change. Not cancelable. Properties: `columnVisibility: VisibilityState`, `columnOrder: ColumnOrderState`, `columnPinning: ColumnPinningState`.
 * @event expand-change - Fired when rows expand or collapse. Not cancelable. Properties: `expanded: ExpandedState`.
 * @event page-change - Fired when the page or the page size changes. Not cancelable. Properties: `pagination: PaginationState`.
 * @event rows-change - Fired after the rows on screen change, or their records when `data` is replaced. Not cancelable. Properties: `rows: Row[]`.
 * @event selection-change - Fired when the user selects or deselects rows. Not cancelable. Properties: `rowSelection: RowSelectionState`.
 * @event filter-change - Fired when a column filter or the search changes. Not cancelable. Properties: `columnFilters: ColumnFiltersState`, `globalFilter: string`.
 * @event data-error - Fired when `dataSource` rejects. Not cancelable. Properties: `error: unknown`.
 *
 * @customElement l-data-table
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class DataTable<TData extends RowData = RowData> extends LuxenElement {
  static override styles = [
    hostStyles,
    tableStyles,
    buttonStyles,
    checkboxStyles,
    visuallyHiddenStyles,
    styles,
  ];

  /** The records, one per row. Replace the array to update the table; mutating it in place is not seen. */
  @property({ attribute: false })
  accessor data: TData[] = [];

  /** Column definitions: TanStack `ColumnDef`s, with luxen keys on `meta`. */
  @property({ attribute: false })
  accessor columns: DataTableColumn<TData>[] = [];

  /** Property of a record that identifies it, used as the row id (slot names, `scrollToRow`). Defaults to the row's index. */
  @property({ attribute: 'row-key' })
  accessor rowKey = '';

  /** Property of a record that holds its sub-records, shown as expandable sub-rows. */
  @property({ attribute: 'sub-rows-key' })
  accessor subRowsKey = '';

  /** Every row can expand to show a detail row, filled by its `row-detail:<rowId>` child. */
  @property({ type: Boolean, attribute: 'row-detail' })
  accessor rowDetail = false;

  /** Accessible name of the table, when no visible `caption` names it. */
  @property()
  accessor label = '';

  /** Current sort (TanStack `SortingState`). */
  @property({ attribute: false })
  accessor sorting: SortingState = [];

  /** The data arrives sorted (by the server, say): the element shows the sort state but keeps the rows' order. Sort the data on `sort-change`. */
  @property({ type: Boolean, attribute: 'manual-sorting' })
  accessor manualSorting = false;

  /** Visibility per column id (TanStack `VisibilityState`). A column absent from it follows its `meta.hidden`. */
  @property({ attribute: false })
  accessor columnVisibility: VisibilityState = {};

  /** Column ids in display order (TanStack `ColumnOrderState`). Empty: the order of `columns`. */
  @property({ attribute: false })
  accessor columnOrder: ColumnOrderState = [];

  /** Columns pinned to the start and end edges (TanStack `ColumnPinningState`). Unset: from each column's `meta.pinned`. */
  @property({ attribute: false })
  accessor columnPinning: ColumnPinningState | undefined = undefined;

  /** Expanded rows (TanStack `ExpandedState`): `true` for all, or a map of row ids. While a filter or the search is on, the parents of the matching sub-rows open by themselves; this state comes back after it. */
  @property({ attribute: false })
  accessor expanded: ExpandedState = {};

  /** Rows per page. `0` shows every row. */
  @property({ type: Number, attribute: 'page-size' })
  accessor pageSize = 0;

  /** Current page (TanStack `PaginationState`). Setting `page-size` starts it on the first page. */
  @property({ attribute: false })
  accessor pagination: PaginationState = { pageIndex: 0, pageSize: 0 };

  /**
   * What turns pages, with `page-size`: `pages`, a pager under the table; `show-more`, a button that
   * adds a page of rows instead of replacing them; `none`, nothing, to turn pages through `table`.
   */
  @property()
  accessor pager: DataTablePager = 'pages';

  /** Shows a button that opens the column manager: show, hide and reorder columns. */
  @property({ type: Boolean, attribute: 'with-column-manager' })
  accessor withColumnManager = false;

  /** Key under which the column manager's choices are kept in `localStorage`. */
  @property({ attribute: 'persist-key' })
  accessor persistKey = '';

  /** How rows are selected, with a checkbox: `single`, one at a time; `multiple`, several, with select all and Shift ranges; `none`. */
  @property()
  accessor selection: DataTableSelection = 'none';

  /** Rows can be selected. */
  private get _selecting() {
    return this.selection === 'single' || this.selection === 'multiple';
  }

  /** Selected rows (TanStack `RowSelectionState`): a map of row ids. */
  @property({ attribute: false })
  accessor rowSelection: RowSelectionState = {};

  /** Which rows can be selected; the others get a disabled checkbox. All of them when unset. */
  @property({ attribute: false })
  accessor selectableRows: ((row: DataTableRow<TData>) => boolean) | undefined = undefined;

  /** Names a row from its data, to style it: a CSS part name added to the row and to each of its cells, several split by spaces. */
  @property({ attribute: false })
  accessor rowPart: ((row: DataTableRow<TData>) => string | undefined) | undefined = undefined;

  /** Column filters (TanStack `ColumnFiltersState`), set by the header filter controls of columns with `meta.filter`. */
  @property({ attribute: false })
  accessor columnFilters: ColumnFiltersState = [];

  /** Text of the search: rows show when a visible column contains it, whatever the case and the accents. It is compared with the column's value, not with the text `cell` makes of it. */
  @property({ attribute: 'global-filter' })
  accessor globalFilter = '';

  /** Shows a search field above the table. */
  @property({ type: Boolean, attribute: 'with-search' })
  accessor withSearch = false;

  /**
   * Loads the rows from a server. Called with the sort, filters, search and page
   * whenever they change (filters and search after a short pause), with a signal
   * aborted when a newer request replaces it; resolve to `{ rows, total }`.
   * Replaces `data`.
   */
  @property({ attribute: false })
  accessor dataSource:
    | ((request: DataTableRequest) => Promise<DataTableResponse<TData>>)
    | undefined = undefined;

  /** Data is loading: the table is marked busy, and shows placeholder rows while it has no data. */
  @property({ type: Boolean, reflect: true })
  accessor loading = false;

  /** Id of the row marked as current (`aria-current`), set by `scrollToRow()`. */
  @property({ attribute: 'current-row', reflect: true })
  accessor currentRow = '';

  @state() private accessor _announcement = '';
  @state() private accessor _politeAnnouncement = '';
  @state() private accessor _serverRows: TData[] = [];
  @state() private accessor _serverTotal = 0;
  /** The last request failed: a message stands in place of the rows. */
  @state() private accessor _failed = false;
  /** What is expanded while a filter is on: everything at first, so a matching sub-row shows. */
  @state() private accessor _filterExpanded: ExpandedState | undefined = undefined;

  private _localize = new LocalizeController(this);
  private _slots = new HasSlotController(this, 'caption', 'toolbar', 'empty', 'loading');
  private _table?: Table<DataTableFeatures, TData>;
  private _unsubscribe?: () => void;
  private _rowsSignature = '';
  private _resizeObserver?: ResizeObserver;
  private _focusAfterMove?: string;
  private _announceTimer?: ReturnType<typeof setTimeout>;
  private _politeTimer?: ReturnType<typeof setTimeout>;
  private _loadingTimer?: ReturnType<typeof setTimeout>;
  private _requestTimer?: ReturnType<typeof setTimeout>;
  private _abort?: AbortController;
  /** A request was pending or under way when the element left the page. */
  private _fetchInterrupted = false;
  /** Shift + Space on a row checkbox: Firefox leaves `shiftKey` off the click it fires. */
  private _rangeKey = false;
  /** The element changed the page itself (new sort or filter, fewer rows): `page-change` is due. */
  private _pageMoved = false;
  /** A page `_fetch()` has asked for already. */
  private _requestedPage?: PaginationState;
  /** The search or a filter changed: the number of results is due once the rows are there. */
  private _resultsDue = false;
  private _loadingAnnounced = false;
  private _focusTableNext = false;
  /** Rows a select all leaves out, while it runs. */
  private _selectAllSkips = new Set<string>();
  private _expandReset = false;
  /** Copies of the last sort and filters, to tell a new array from a new query. */
  private _lastSorting?: SortingState;
  private _lastFilters?: ColumnFiltersState;
  private _filtersSource?: ColumnFiltersState;
  private _filters: ColumnFiltersState = [];
  private _collatorLang?: string;
  private _collatorNow?: Intl.Collator;
  private _columnsSource?: DataTableColumn<TData>[];
  private _columnsResolved: AnyColumnDef[] = [];

  /** The TanStack table instance driving the element: its API (`nextPage()`, `getColumn()`…) changes the table and fires the matching events. */
  get table(): Table<DataTableFeatures, TData> {
    if (!this._table) {
      this._table = constructTable<DataTableFeatures, TData>({ ...this._options(), features });
      collators.set(this._table, this._collator());
    }
    return this._table;
  }

  /** The rows on screen, in order: after sorting, expanding and paging. Render `cell:` children for these only. */
  get visibleRows(): readonly DataTableRow<TData>[] {
    return this.table.getRowModel().rows;
  }

  override connectedCallback() {
    super.connectedCallback();
    const sub = this.table.store.subscribe(() => this.requestUpdate());
    this._unsubscribe = () => sub.unsubscribe();
    this._resizeObserver = new ResizeObserver(() => this._measurePins());
    // Back in the page after a move: the table is already rendered, and no
    // update comes to observe it again.
    const tableEl = this.renderRoot.querySelector('table');
    if (tableEl) this._observe(tableEl);
    // A request cut short by the move is sent again.
    if (this._fetchInterrupted) {
      this._fetchInterrupted = false;
      void this._fetch();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._unsubscribe?.();
    this._resizeObserver?.disconnect();
    clearTimeout(this._announceTimer);
    clearTimeout(this._politeTimer);
    clearTimeout(this._loadingTimer);
    this._fetchInterrupted =
      Boolean(this.dataSource) && (this.loading || this._requestTimer !== undefined);
    clearTimeout(this._requestTimer);
    this._requestTimer = undefined;
    this._abort?.abort();
  }

  /** Loads the rows again from `dataSource`. */
  reload(): Promise<void> {
    clearTimeout(this._requestTimer);
    this._requestTimer = undefined;
    return this._fetch();
  }

  private async _fetch() {
    const dataSource = this.dataSource;
    if (!dataSource) return;
    this._abort?.abort();
    const controller = new AbortController();
    this._abort = controller;
    this.loading = true;
    try {
      const { rows, total } = await dataSource({
        sorting: this.sorting,
        columnFilters: this.columnFilters,
        globalFilter: this.globalFilter,
        pagination: this.pagination,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      // The page is gone (its last row deleted, say): load the last one instead.
      if (this._movedToLastPage(total)) {
        this._requestedPage = this.pagination;
        await this._fetch();
        return;
      }
      this._failed = false;
      this._serverRows = rows;
      this._serverTotal = total;
    } catch (error) {
      if (controller.signal.aborted) return;
      this._failed = true;
      this._serverRows = [];
      this._announcePolite(() => this._localize.term('loadFailed'));
      this.dispatchEvent(new DataErrorEvent(error));
    } finally {
      if (this._abort === controller) this.loading = false;
    }
  }

  /** Turns to the last page when the current one is past it. `false` when the page exists. */
  private _movedToLastPage(total: number): boolean {
    const { pageIndex, pageSize } = this.pagination;
    // With no row, the page may be waiting for its data: keep it.
    // A `total` left out by the server says nothing about the pages.
    if (!(pageSize > 0) || !Number.isFinite(total) || total <= 0) return false;
    const last = Math.ceil(total / pageSize) - 1;
    if (pageIndex <= last) return false;
    this.pagination = { ...this.pagination, pageIndex: last };
    this._pageMoved = true;
    return true;
  }

  /**
   * Brings a row into view, and marks it as the current row unless `mark` is
   * false. Turns to its page (or shows more rows) and expands its parents when
   * needed. Resolves to `false` when no row has this id.
   */
  async scrollToRow(rowId: string, { mark = true }: { mark?: boolean } = {}): Promise<boolean> {
    const table = this.table;
    let row: DataTableRow<TData> | undefined;
    try {
      row = table.getRow(rowId, true);
    } catch {
      return false;
    }
    if (!row) return false;

    const parents = row.getParentRows();
    const open = this._filterExpanded ?? this.expanded;
    if (parents.length && open !== true) {
      const expanded = { ...open };
      for (const parent of parents) expanded[parent.id] = true;
      table.setExpanded(expanded);
    }

    const { pageSize, pageIndex } = this.pagination;
    if (pageSize > 0) {
      const index = table.getPrePaginatedRowModel().rows.findIndex((r) => r.id === rowId);
      if (index >= 0) {
        if (this.pager === 'show-more') {
          if (index >= pageSize) {
            const step = this.pageSize || pageSize;
            table.setPagination({ pageIndex: 0, pageSize: Math.ceil((index + 1) / step) * step });
          }
        } else if (Math.floor(index / pageSize) !== pageIndex) {
          table.setPageIndex(Math.floor(index / pageSize));
        }
      }
    }

    if (mark) this.currentRow = rowId;
    await this.updateComplete;
    const tr = this.renderRoot.querySelector(`tr[data-row-id="${CSS.escape(rowId)}"]`);
    tr?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return Boolean(tr);
  }

  // --- State ----------------------------------------------------------------

  private _leafDefs() {
    return leafDefs(this.columns as AnyColumnDef[]);
  }

  private _visibilityState(): VisibilityState {
    const defaults: VisibilityState = {};
    for (const def of this._leafDefs()) if (def.meta?.hidden) defaults[defId(def)] = false;
    return { ...defaults, ...this.columnVisibility };
  }

  private _pinningState(): ColumnPinningState {
    if (this.columnPinning) return this.columnPinning;
    const pinning: ColumnPinningState = { start: [], end: [] };
    for (const def of this._leafDefs()) {
      if (def.meta?.pinned) pinning[def.meta.pinned].push(defId(def));
    }
    return pinning;
  }

  /** `columns` with their filter functions, rebuilt only when `columns` is replaced (TanStack needs stable columns). */
  private _columns() {
    if (this._columnsSource !== this.columns) {
      this._columnsSource = this.columns;
      this._columnsResolved = withFilterFns(this.columns as AnyColumnDef[]);
    }
    return this._columnsResolved as DataTableColumn<TData>[];
  }

  /** Back to the first page: the sort and the filters change what each page holds. */
  private _firstPage() {
    if (this.pagination.pageIndex === 0) return;
    this.pagination = { ...this.pagination, pageIndex: 0 };
    this._pageMoved = true;
  }

  private get _filtering() {
    return this.globalFilter !== '' || this.columnFilters.length > 0;
  }

  private _options() {
    const rowKey = this.rowKey;
    const subRowsKey = this.subRowsKey;
    const server = Boolean(this.dataSource);
    const selectableRows = this.selectableRows;
    const visibility = this._visibilityState();
    // The search leaves hidden columns out: a match there could not be seen.
    const hidden = new Set(Object.keys(visibility).filter((id) => !visibility[id]));
    const searchVisible = Object.assign(
      (row: { getValue: (id: string) => unknown }, id: string, text: unknown) =>
        !hidden.has(id) && includesText(row, id, text),
      { resolveFilterValue: fold },
    );
    return {
      data: server ? this._serverRows : this.data,
      columns: this._columns(),
      getRowId: rowKey
        ? (row: TData) => String((row as Record<string, unknown>)[rowKey])
        : undefined,
      getSubRows: subRowsKey
        ? (row: TData) => (row as Record<string, unknown>)[subRowsKey] as TData[] | undefined
        : undefined,
      getRowCanExpand: this.rowDetail ? () => true : undefined,
      state: {
        sorting: this.sorting,
        columnVisibility: visibility,
        columnOrder: this.columnOrder,
        columnPinning: this._pinningState(),
        expanded: this._filterExpanded ?? this.expanded,
        pagination: this.pagination,
        rowSelection: this.rowSelection,
        columnFilters: this._filters,
        globalFilter: this.globalFilter,
      },
      // New records keep the page and the expanded rows: an action on a row
      // replaces `data`. `willUpdate` turns the page, or closes rows that have no
      // `row-key`, when it has to.
      autoResetPageIndex: false,
      autoResetExpanded: false,
      // A parent stays when one of its sub-rows matches.
      filterFromLeafRows: true,
      enableRowSelection: this._selecting
        ? selectableRows
          ? (row: DataTableRow<TData>) => selectableRows(row)
          : true
        : false,
      enableMultiRowSelection: this.selection === 'multiple',
      isRowRangeSelectionEvent: (event: unknown) =>
        this._rangeKey || Boolean((event as MouseEvent | undefined)?.shiftKey),
      globalFilterFn: searchVisible,
      manualFiltering: server,
      rowCount: server ? this._serverTotal : undefined,
      // Every column starts ascending, like the APG sortable table; a click
      // toggles between the two directions.
      sortDescFirst: false,
      enableSortingRemoval: false,
      // One sorted column at a time, as in the APG sortable table: ARIA puts
      // `aria-sort` on one header only. Shift + click replaces the sort too.
      enableMultiSort: false,
      manualSorting: this.manualSorting || server,
      manualPagination: server || !(this.pagination.pageSize > 0),
      onSortingChange: (updater: Updater<SortingState>) => {
        this.sorting = functionalUpdate(updater, this.sorting);
        this._firstPage();
        this._announceSort();
        this.dispatchEvent(new SortChangeEvent(this.sorting));
      },
      onColumnVisibilityChange: (updater: Updater<VisibilityState>) => {
        this.columnVisibility = functionalUpdate(updater, this._visibilityState());
        this._columnsChanged();
      },
      onColumnOrderChange: (updater: Updater<ColumnOrderState>) => {
        this.columnOrder = functionalUpdate(updater, this.columnOrder);
        this._columnsChanged();
      },
      onColumnPinningChange: (updater: Updater<ColumnPinningState>) => {
        this.columnPinning = functionalUpdate(updater, this._pinningState());
        this._columnsChanged();
      },
      onRowSelectionChange: (updater: Updater<RowSelectionState>) => {
        const next = functionalUpdate(updater, this.rowSelection);
        for (const id of this._selectAllSkips) if (!this.rowSelection[id]) delete next[id];
        this.rowSelection = next;
        this._announcePolite(() =>
          this._localize.term('rowsSelected', Object.keys(this.rowSelection).length),
        );
        this.dispatchEvent(new RowSelectionChangeEvent(this.rowSelection));
      },
      onColumnFiltersChange: (updater: Updater<ColumnFiltersState>) => {
        this.columnFilters = functionalUpdate(updater, this.columnFilters);
        this._firstPage();
        this.dispatchEvent(new FilterChangeEvent(this.columnFilters, this.globalFilter));
      },
      onGlobalFilterChange: (updater: Updater<string>) => {
        this.globalFilter = functionalUpdate(updater, this.globalFilter) ?? '';
        this._firstPage();
        this.dispatchEvent(new FilterChangeEvent(this.columnFilters, this.globalFilter));
      },
      onExpandedChange: (updater: Updater<ExpandedState>) => {
        if (this._filterExpanded !== undefined) {
          this._filterExpanded = functionalUpdate(updater, this._filterExpanded);
          return;
        }
        this.expanded = functionalUpdate(updater, this.expanded);
        this.dispatchEvent(new ExpandChangeEvent(this.expanded));
      },
      onPaginationChange: (updater: Updater<PaginationState>) => {
        const next = functionalUpdate(updater, this.pagination);
        if (
          next.pageIndex === this.pagination.pageIndex &&
          next.pageSize === this.pagination.pageSize
        ) {
          return;
        }
        this.pagination = next;
        this.dispatchEvent(new PageChangeEvent(this.pagination));
      },
    };
  }

  private _columnsChanged() {
    const columns = {
      columnVisibility: this._visibilityState(),
      columnOrder: this.columnOrder,
      columnPinning: this._pinningState(),
    };
    if (this.persistKey) {
      try {
        localStorage.setItem(
          this.persistKey,
          JSON.stringify({
            version: STORAGE_VERSION,
            columnVisibility: this.columnVisibility,
            columnOrder: this.columnOrder,
            columnPinning: this.columnPinning,
          }),
        );
      } catch {
        // Storage full or blocked: the choices last for this page only.
      }
    }
    this.dispatchEvent(new ColumnChangeEvent(columns));
  }

  private _restoreColumns() {
    let saved: Partial<{
      version: number;
      columnVisibility: VisibilityState;
      columnOrder: ColumnOrderState;
      columnPinning: ColumnPinningState;
    }> | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(this.persistKey) ?? 'null');
    } catch {
      return;
    }
    if (!saved || saved.version !== STORAGE_VERSION) return;
    if (saved.columnVisibility) this.columnVisibility = saved.columnVisibility;
    if (Array.isArray(saved.columnOrder)) this.columnOrder = saved.columnOrder;
    if (saved.columnPinning) this.columnPinning = saved.columnPinning;
  }

  /** Back to the columns as defined: visibility, order and pinning from `columns`. */
  resetColumns() {
    this.columnVisibility = {};
    this.columnOrder = [];
    this.columnPinning = undefined;
    this._columnsChanged();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('persistKey') && this.persistKey) this._restoreColumns();
    // A new page size starts on the first page; a `pagination` already at that
    // size (set by the page before the first render) is kept.
    if (changed.has('pageSize') && this.pagination.pageSize !== this.pageSize) {
      this.pagination = { pageIndex: 0, pageSize: this.pageSize };
    }
    // An equal array, written inline in a template, is not a new query.
    const sorted = changed.has('sorting') && !sameQuery(this._lastSorting, this.sorting);
    const filtered =
      changed.has('globalFilter') ||
      (changed.has('columnFilters') && !sameQuery(this._lastFilters, this.columnFilters));
    if (changed.has('sorting')) this._lastSorting = copyQuery(this.sorting);
    if (changed.has('columnFilters')) this._lastFilters = copyQuery(this.columnFilters);
    // A sort or a filter set by the page: the user's own went through the
    // table's handlers. Before the first render, the page's `pagination` stands.
    if (this.hasUpdated && (filtered || sorted) && !changed.has('pagination')) {
      this._firstPage();
    }
    // The rows kept depend on the columns shown too, which TanStack does not
    // watch: a new array of filters makes it filter again.
    if (
      this._filtersSource !== this.columnFilters ||
      changed.has('columnVisibility') ||
      changed.has('columns')
    ) {
      this._filtersSource = this.columnFilters;
      this._filters = [...this.columnFilters];
    }
    // Without `row-key`, an id is a place in the list: another record may have
    // taken it, and must not open in turn.
    const before = changed as Map<PropertyKey, unknown>;
    const previousRows = before.get(this.dataSource ? '_serverRows' : 'data') as
      | TData[]
      | undefined;
    const moved = !this.rowKey && Boolean(previousRows?.length);
    if (
      moved &&
      !changed.has('expanded') &&
      this.expanded !== true &&
      Object.keys(this.expanded).length > 0
    ) {
      this.expanded = {};
      this._expandReset = true;
    }
    // Detail rows open with the same state: leave them as they are.
    const opens =
      this._filtering && Boolean(this.subRowsKey) && !this.rowDetail && !this.dataSource;
    if (!opens) this._filterExpanded = undefined;
    else if (filtered || moved || this._filterExpanded === undefined) this._filterExpanded = true;

    if (this._table) {
      collators.set(this._table, this._collator());
      if (changed.size > 0) {
        this._syncTable();
        if (
          !this.dataSource &&
          this.pagination.pageIndex > 0 &&
          this._movedToLastPage(this._table.getPrePaginatedRowModel().rows.length)
        ) {
          this._syncTable();
        }
      }
    }
    if (this.hasUpdated && filtered) this._resultsDue = true;
    // The button that loads again goes with the message: keep focus in the table.
    if ((changed as Map<PropertyKey, unknown>).get('_failed') === true && this._retryFocused()) {
      this._focusTableNext = true;
    }
    if (this.dataSource) {
      const paged =
        changed.has('pagination') && !this._pageMoved && this.pagination !== this._requestedPage;
      const other = changed.has('dataSource') || changed.has('sorting') || paged;
      if (filtered || changed.has('columnFilters') || other) {
        clearTimeout(this._requestTimer);
        // Filters and search wait for a pause in typing; a sort or a page loads at once.
        this._requestTimer = setTimeout(
          () => {
            this._requestTimer = undefined;
            void this._fetch();
          },
          other ? 0 : 250,
        );
      }
    }
    // After the request above is planned: it tells an outdated response.
    if (changed.has('loading')) this._announceLoading();
  }

  private _collator(): Intl.Collator {
    const lang = this._localize.lang();
    if (!this._collatorNow || lang !== this._collatorLang) {
      this._collatorLang = lang;
      this._collatorNow = collatorFor(lang);
    }
    return this._collatorNow;
  }

  private _syncTable() {
    this._table?.setOptions((prev) => ({ ...prev, ...this._options() }));
  }

  /** In the column manager, the two columns that change places glide. */
  private _moves = new MoveAnimation();

  protected override update(changed: PropertyValues<this>) {
    const reordered = changed.has('columnOrder') && this.withColumnManager;
    if (reordered) this._moves.capture(this.renderRoot.querySelectorAll('.column-manager li'));
    super.update(changed);
    if (this._focusAfterMove) {
      const button = this.renderRoot.querySelector<HTMLElement>(
        `[data-focus-key="${CSS.escape(this._focusAfterMove)}"]`,
      );
      if (button) focusInPlace(button);
      this._focusAfterMove = undefined;
    }
    if (reordered) this._moves.play();
  }

  protected override updated(changed: PropertyValues<this>) {
    const rows = this.visibleRows;
    const signature = rows.map((row) => row.id).join('\u0000');
    // New records under the same ids count too: a slot renders `row.original`.
    const newRecords =
      changed.has('data') || (changed as Map<PropertyKey, unknown>).has('_serverRows');
    if (signature !== this._rowsSignature || newRecords) {
      this._rowsSignature = signature;
      this.dispatchEvent(new RowsChangeEvent(rows as readonly DataTableRow[]));
    }

    if (this._expandReset) {
      this._expandReset = false;
      this.dispatchEvent(new ExpandChangeEvent(this.expanded));
    }

    if (this._pageMoved) {
      this._pageMoved = false;
      this.dispatchEvent(new PageChangeEvent(this.pagination));
    }

    const tableEl = this.renderRoot.querySelector('table');
    if (tableEl) this._observe(tableEl);
    this._measurePins();

    // A new page starts at its first row; show more keeps the reader's place.
    const previous = changed.get('pagination');
    if (previous && previous.pageIndex !== this.pagination.pageIndex && tableEl?.parentElement) {
      tableEl.parentElement.scrollTop = 0;
    }

    // A server's results are counted once they are loaded (`_announceLoading`).
    if (this._resultsDue && !this.dataSource) this._announceResults();

    if (this._focusTableNext) {
      this._focusTableNext = false;
      this._focusTable();
    }
  }

  /** The table and its scroller: either one changing size can start or end the scrolling. */
  private _observe(tableEl: HTMLElement) {
    this._resizeObserver?.observe(tableEl);
    if (tableEl.parentElement) this._resizeObserver?.observe(tableEl.parentElement);
  }

  /**
   * A scroller that has something to scroll takes focus, so the arrow keys
   * scroll it, with the table's name. Set here rather than in the template: it
   * depends on sizes known once rendered.
   */
  private _syncScroller(scroller: HTMLElement) {
    const scrolls =
      scroller.scrollWidth > scroller.clientWidth + 1 ||
      scroller.scrollHeight > scroller.clientHeight + 1;
    const captioned = !this.label && this._slots.test('caption');
    const named = scrolls && (Boolean(this.label) || captioned);
    const set = (name: string, value: string | false) => {
      if (value === false) scroller.removeAttribute(name);
      else scroller.setAttribute(name, value);
    };
    set('tabindex', scrolls && '0');
    set('role', named && 'region');
    set('aria-label', named && !captioned && this.label);
    set('aria-labelledby', named && captioned && 'caption');
  }

  /** Browsers leave a control half under a pinned column where it is: bring it all into view. */
  private _onFocusIn = (e: FocusEvent) => {
    const control = e.target as HTMLElement;
    if (e.currentTarget === control || !control.matches(':focus-visible')) return;
    const path = e.composedPath().filter((node) => node instanceof HTMLElement);
    if (path.some((node) => node.dataset.pinned !== undefined)) return;
    const scroller = e.currentTarget as HTMLElement;
    const top = scroller.scrollTop;
    control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // The header sticks: only its sideways position can hide a control.
    if (path.some((node) => node.localName === 'thead')) scroller.scrollTop = top;
  };

  /** Sticky offsets of pinned columns: the widths of the pinned columns before them. */
  private _measurePins() {
    const tableEl = this.renderRoot.querySelector<HTMLElement>('table');
    if (!tableEl || !this._table) return;
    // The sticky header's height, kept clear when a row scrolls into view.
    const thead = tableEl.querySelector('thead');
    tableEl.parentElement?.style.setProperty(
      '--_header-height',
      `${thead?.getBoundingClientRect().height ?? 0}px`,
    );
    if (tableEl.parentElement) this._syncScroller(tableEl.parentElement);
    // Each row of a grouped header sticks under the rows above it.
    let top = 0;
    for (const tr of thead?.rows ?? []) {
      tr.style.setProperty('--_header-top', `${top}px`);
      top += tr.getBoundingClientRect().height;
    }
    const sides = {
      start: this._table.getStartVisibleLeafColumns(),
      end: this._table.getEndVisibleLeafColumns(),
    };
    for (const side of ['start', 'end'] as const) {
      const columns = sides[side];
      // Offsets add up from the table's edge inwards: start columns from the
      // first one, end columns from the last one.
      // A sticky selection column comes first at the start edge.
      const select = tableEl.querySelector<HTMLElement>('thead th.select-cell[data-pinned]');
      let offset = side === 'start' && select ? select.getBoundingClientRect().width : 0;
      for (let index = 0; index < columns.length; index++) {
        const column = columns[side === 'start' ? index : columns.length - 1 - index];
        tableEl.style.setProperty(`--_pin-${side}-${index}`, `${offset}px`);
        const th = tableEl.querySelector<HTMLElement>(
          `thead th[data-column-id="${CSS.escape(column.id)}"]:not([data-group])`,
        );
        offset += th?.getBoundingClientRect().width ?? 0;
      }
      // Kept clear when a control takes focus, or it would sit under the pinned columns.
      tableEl.parentElement?.style.setProperty(`--_pinned-${side}`, `${offset}px`);
    }
  }

  // --- Announcements --------------------------------------------------------

  private _columnName(id: string): string {
    const column = this.table.getColumn(id);
    const def = column?.columnDef;
    if (def?.meta?.label) return def.meta.label;
    return typeof def?.header === 'string' ? def.header : id;
  }

  private _announceSort() {
    const sort = this.sorting[0];
    const name = sort ? this._columnName(sort.id) : '';
    const message = !sort
      ? ''
      : sort.desc
        ? this._localize.term('sortedDescending', name)
        : this._localize.term('sortedAscending', name);
    // Cleared first, so the same message twice in a row is announced twice.
    this._announcement = '';
    clearTimeout(this._announceTimer);
    this._announceTimer = setTimeout(() => (this._announcement = message), 100);
  }

  /** `message` is read when it is said: the rows may still change until then. */
  private _announcePolite(message: () => string, delay = 100) {
    this._politeAnnouncement = '';
    clearTimeout(this._politeTimer);
    this._politeTimer = setTimeout(() => (this._politeAnnouncement = message()), delay);
  }

  /** How many records match, after a pause in typing. */
  private _announceResults() {
    this._resultsDue = false;
    this._announcePolite(
      () => {
        const count = this.dataSource
          ? this._serverTotal
          : this.table.getFilteredRowModel().rows.length;
        if (count) return this._localize.term('resultCount', count);
        return this._localize.term(this._filtering ? 'noResults' : 'noData');
      },
      this.dataSource ? 100 : 500,
    );
  }

  /** Says a load that lasts, then how many rows it brought. A quick one goes unsaid. */
  private _announceLoading() {
    clearTimeout(this._loadingTimer);
    if (this.loading) {
      this._loadingTimer = setTimeout(() => {
        this._loadingAnnounced = true;
        this._announcePolite(() => this._localize.term('loading'), 0);
      }, 500);
      return;
    }
    // This response answers an earlier query: the count waits for the next one.
    if (this._requestTimer !== undefined) return;
    if (this._failed) {
      this._resultsDue = false;
    } else if (this._loadingAnnounced || (this._resultsDue && this.dataSource)) {
      this._announceResults();
    }
    this._loadingAnnounced = false;
  }

  // --- Column manager -------------------------------------------------------

  private _moveColumn(id: string, delta: -1 | 1) {
    const table = this.table;
    const center = table.getCenterLeafColumns().map((c) => c.id);
    const from = center.indexOf(id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= center.length) return;
    const order = table.getAllLeafColumns().map((c) => c.id);
    const target = center[to];
    const a = order.indexOf(id);
    const b = order.indexOf(target);
    order[a] = target;
    order[b] = id;
    this._focusAfterMove = `${delta < 0 ? 'up' : 'down'}:${id}`;
    table.setColumnOrder(order);
  }

  private _renderColumnManager() {
    const table = this.table;
    const popoverTag = staticTag('popover');
    const pinned = (side: 'start' | 'end') =>
      side === 'start' ? table.getStartLeafColumns() : table.getEndLeafColumns();
    const center = table.getCenterLeafColumns();
    const item = (column: (typeof center)[number], movable: boolean, index: number) => {
      const name = this._columnName(column.id);
      const isFirst = !movable || index === 0;
      const isLast = !movable || index === center.length - 1;
      return html`<li>
        <label>
          <input
            type="checkbox"
            class=${cls('checkbox')}
            .checked=${column.getIsVisible()}
            ?disabled=${!column.getCanHide()}
            @change=${(e: Event) => column.toggleVisibility((e.target as HTMLInputElement).checked)}
          />
          <span>${name}</span>
        </label>
        ${
          movable
            ? html`<button
                  type="button"
                  class="move"
                  data-direction="up"
                  data-focus-key=${`up:${column.id}`}
                  aria-label=${this._localize.term('moveColumnUp', name)}
                  aria-disabled=${isFirst ? 'true' : nothing}
                  @click=${() => !isFirst && this._moveColumn(column.id, -1)}
                ></button
                ><button
                  type="button"
                  class="move"
                  data-direction="down"
                  data-focus-key=${`down:${column.id}`}
                  aria-label=${this._localize.term('moveColumnDown', name)}
                  aria-disabled=${isLast ? 'true' : nothing}
                  @click=${() => !isLast && this._moveColumn(column.id, 1)}
                ></button>`
            : nothing
        }
      </li>`;
    };
    return staticHtml`
      <button id="column-manager-trigger" type="button" class=${cls('button')}>
        ${this._localize.term('columns')}
      </button>
      <${popoverTag} for="column-manager-trigger" placement="bottom-end" without-arrow>
        <div class="column-manager">
          <ul aria-label=${this._localize.term('columns')}>
            ${pinned('start').map((c) => item(c, false, 0))}
            ${repeat(
              center,
              (c) => c.id,
              (c, i) => item(c, true, i),
            )}
            ${pinned('end').map((c) => item(c, false, 0))}
          </ul>
          <button type="button" class=${cls('button')} @click=${() => this.resetColumns()}>
            ${this._localize.term('resetColumns')}
          </button>
        </div>
      </${popoverTag}>
    `;
  }

  // --- Render ---------------------------------------------------------------

  private _pinInfo() {
    const table = this.table;
    const info = new Map<string, { side: 'start' | 'end'; index: number; edge: boolean }>();
    const start = table.getStartVisibleLeafColumns();
    start.forEach((c, i) =>
      info.set(c.id, { side: 'start', index: i, edge: i === start.length - 1 }),
    );
    const end = table.getEndVisibleLeafColumns();
    end.forEach((c, i) =>
      info.set(c.id, { side: 'end', index: end.length - 1 - i, edge: i === 0 }),
    );
    return info;
  }

  protected override render() {
    const table = this.table;
    const rows = table.getRowModel().rows;
    const headerGroups = table.getHeaderGroups();
    const selecting = this._selecting;
    const columnCount = Math.max(table.getVisibleLeafColumns().length, 1) + (selecting ? 1 : 0);
    const pins = this._pinInfo();
    const hasRows = rows.length > 0;
    const expandable = this.rowDetail || Boolean(this.subRowsKey);
    const server = Boolean(this.dataSource);
    const { pageSize, pageIndex } = this.pagination;
    const total = server
      ? this._serverTotal
      : pageSize > 0
        ? table.getPrePaginatedRowModel().rows.length
        : rows.length;
    const partial = pageSize > 0 && total > rows.length;
    const firstIndex = partial ? (this.pager === 'show-more' ? 0 : pageIndex * pageSize) : 0;
    const hasToolbar = this.withColumnManager || this.withSearch || this._slots.test('toolbar');
    const hasMore = this.pager === 'show-more' && pageSize > 0 && rows.length < total;
    const pageCount = pageSize > 0 ? Math.max(Math.ceil(total / pageSize), 1) : 1;
    const hasPager = pageSize > 0 && this.pager === 'pages' && pageCount > 1;
    const stickySelect = selecting && table.getStartVisibleLeafColumns().length > 0;
    // A totals row: the leaf footers, once a column sets one. Hidden with no rows to sum.
    const footers = table.getFooterGroups()[0]?.headers ?? [];
    const hasTotals = hasRows && footers.some((h) => h.column.columnDef.footer !== undefined);
    // Open detail rows are rows too. A server's are known for its page only.
    const openDetails = (list: typeof rows) =>
      this.rowDetail ? list.filter((row) => row.getIsExpanded()).length : 0;
    const allRows = partial && !server ? table.getPrePaginatedRowModel().rows : rows;
    const rowCount = headerGroups.length + total + openDetails(allRows) + (hasTotals ? 1 : 0);
    let rowIndex =
      headerGroups.length +
      firstIndex +
      (partial && !server ? openDetails(allRows.slice(0, firstIndex)) : 0);
    const rowIndexes = rows.map((row) => {
      rowIndex += 1;
      const index = rowIndex;
      if (this.rowDetail && row.getIsExpanded()) rowIndex += 1;
      return index;
    });

    return html`
      <div
        part="toolbar"
        class="toolbar"
        ?hidden=${!hasToolbar}
      >
        ${this.withSearch ? this._renderSearch() : nothing}
        <slot name="toolbar"></slot>
        ${this.withColumnManager ? this._renderColumnManager() : nothing}
      </div>
      <div
        part="scroller"
        class="scroller"
        @focusin=${this._onFocusIn}
      >
        <table
          part="table"
          class=${cls('table')}
          aria-label=${this.label || nothing}
          aria-busy=${this.loading ? 'true' : nothing}
          aria-rowcount=${partial ? rowCount : nothing}
        >
          <caption
            id="caption"
            ?hidden=${!this._slots.test('caption')}
          >
            <slot name="caption"></slot>
          </caption>
          <thead>
            ${headerGroups.map(
              (group, i) =>
                html`<tr aria-rowindex=${partial ? i + 1 : nothing}>
                  ${selecting && i === 0 ? this._renderSelectAll(headerGroups.length, stickySelect) : nothing}
                  ${this._headerCells(headerGroups, i).map(({ header, rowSpan }) =>
                    this._renderHeader(header, pins, rowSpan),
                  )}
                </tr>`,
            )}
          </thead>
          <tbody>
            ${
              hasRows
                ? repeat(
                    rows,
                    (row) => row.id,
                    (row, i) =>
                      this._renderRow(row, {
                        pins,
                        expandable,
                        columnCount,
                        stickySelect,
                        rowIndex: partial ? rowIndexes[i] : undefined,
                      }),
                  )
                : this._renderMessage(columnCount)
            }
          </tbody>
          ${
            hasTotals
              ? html`<tfoot>
                  <tr aria-rowindex=${partial ? rowCount : nothing}>
                    ${
                      selecting
                        ? html`<td
                            class="select-cell"
                            data-pinned=${stickySelect ? 'start' : nothing}
                          ></td>`
                        : nothing
                    }
                    ${footers.map((header) => this._renderFooter(header, pins))}
                  </tr>
                </tfoot>`
              : nothing
          }
        </table>
      </div>
      <div
        part="footer"
        class="footer"
        ?hidden=${!hasMore && !hasPager}
      >
        ${
          hasPager
            ? this._renderPager(pageIndex, pageCount)
            : html`<button
                type="button"
                class=${cls('button')}
                ?hidden=${!hasMore}
                @click=${this._onShowMore}
              >
                ${this._localize.term('showMore')}
              </button>`
        }
      </div>
      <div
        class=${cls('visually-hidden')}
        aria-live="assertive"
        aria-atomic="true"
      >
        ${this._announcement}
      </div>
      <div
        class=${cls('visually-hidden')}
        aria-live="polite"
        aria-atomic="true"
      >
        ${this._politeAnnouncement}
      </div>
    `;
  }

  private _renderSearch() {
    return html`<input
      part="search"
      class="search"
      type="search"
      aria-label=${this._localize.term('search')}
      placeholder=${this._localize.term('search')}
      .value=${live(this.globalFilter)}
      @input=${(e: Event) => this.table.setGlobalFilter((e.target as HTMLInputElement).value)}
    />`;
  }

  private _renderPager(pageIndex: number, pageCount: number) {
    const table = this.table;
    const first = pageIndex === 0;
    const last = pageIndex >= pageCount - 1;
    return html`<nav
      class="pager"
      aria-label=${this._localize.term('pagination')}
    >
      <button
        type="button"
        class=${cls('button')}
        aria-disabled=${first ? 'true' : nothing}
        @click=${() => !first && table.previousPage()}
      >
        ${this._localize.term('previousPage')}
      </button>
      <span
        class="page-status"
        aria-live="polite"
      >
        ${this._localize.term('pageOf', pageIndex + 1, pageCount)}
      </span>
      <button
        type="button"
        class=${cls('button')}
        aria-disabled=${last ? 'true' : nothing}
        @click=${() => !last && table.nextPage()}
      >
        ${this._localize.term('nextPage')}
      </button>
    </nav>`;
  }

  /** Parents that match no filter themselves, shown for a sub-row that does. */
  private _keptParents() {
    const kept = new Set<string>();
    if (!this._filtering || !this.subRowsKey) return kept;
    for (const row of this.table.getFilteredRowModel().flatRows) {
      if (Object.values(row.columnFilters ?? {}).includes(false)) kept.add(row.id);
    }
    return kept;
  }

  /** Select all is about the rows that match: not the parents shown around them. */
  private _allSelected(kept: Set<string>) {
    if (kept.size === 0) return this.table.getIsAllRowsSelected();
    const rows = this.table
      .getFilteredRowModel()
      .flatRows.filter((row) => !kept.has(row.id) && row.getCanSelect());
    return rows.length > 0 && rows.every((row) => row.getIsSelected());
  }

  private _onSelectAll = (e: Event) => {
    this._selectAllSkips = this._keptParents();
    this.table.getToggleAllRowsSelectedHandler()(e);
    this._selectAllSkips = new Set();
  };

  private _renderSelectAll(rowSpan: number, sticky: boolean) {
    const table = this.table;
    const multiple = this.selection === 'multiple';
    const all = multiple && this._allSelected(this._keptParents());
    return html`<th
      scope="col"
      part="header-cell"
      class="select-cell"
      rowspan=${rowSpan > 1 ? rowSpan : nothing}
      data-pinned=${sticky ? 'start' : nothing}
    >
      ${
        multiple
          ? html`<input
              type="checkbox"
              class=${cls('checkbox')}
              aria-label=${this._localize.term('selectAllRows')}
              .checked=${live(all)}
              .indeterminate=${live(table.getIsSomeRowsSelected() && !all)}
              @click=${this._onSelectAll}
            />`
          : html`<span class=${cls('visually-hidden')}>${this._localize.term('selectRow')}</span>`
      }
    </th>`;
  }

  private _renderSelectCell(
    row: DataTableRow<TData>,
    rowHeaderId: string,
    sticky: boolean,
    part: string,
  ) {
    const id = domId('select', row.id);
    return html`<td
      part=${part}
      class="select-cell"
      data-pinned=${sticky ? 'start' : nothing}
    >
      <input
        type="checkbox"
        class=${cls('checkbox')}
        id=${id}
        aria-label=${this._localize.term('selectRow')}
        aria-labelledby=${rowHeaderId ? `${id} ${rowHeaderId}` : nothing}
        .checked=${live(row.getIsSelected())}
        .indeterminate=${live(row.getIsSomeSelected())}
        ?disabled=${!row.getCanSelect()}
        @keydown=${(e: KeyboardEvent) => (this._rangeKey = e.key === ' ' && e.shiftKey)}
        @blur=${() => (this._rangeKey = false)}
        @click=${(e: Event) => {
          row.getToggleSelectedHandler()(e);
          this._rangeKey = false;
        }}
      />
    </td>`;
  }

  private _onShowMore = async () => {
    const step = this.pageSize || this.pagination.pageSize;
    this.table.setPagination((prev) => ({ pageIndex: 0, pageSize: prev.pageSize + step }));
    await this.updateComplete;
    // The button goes once every row shows: keep focus in the table.
    const footer = this.renderRoot.querySelector<HTMLElement>('.footer');
    if (footer?.hidden) this._focusTable();
  };

  private _focusTable() {
    const table = this.renderRoot.querySelector<HTMLElement>('table');
    if (!table) return;
    // Focusable only while it holds focus: at any other time a click in a
    // cell focuses nothing, as on a native table, instead of the whole table.
    table.tabIndex = -1;
    table.addEventListener('blur', () => table.removeAttribute('tabindex'), { once: true });
    table.focus();
  }

  /** Focus is on the button that loads again: the element's, or one in the `error` slot. */
  private _retryFocused() {
    if ((this.renderRoot as ShadowRoot).activeElement?.classList.contains('retry')) return true;
    const active = (this.getRootNode() as Document | ShadowRoot).activeElement;
    return [...this.children].some((child) => child.slot === 'error' && child.contains(active));
  }

  private _onRetry = () => {
    if (!this.loading) void this.reload();
  };

  private _renderMessage(columnCount: number) {
    // Stays while loading again, so its button keeps focus until the rows are there.
    if (this._failed && this.dataSource) {
      return html`<tr>
        <td
          class="message"
          colspan=${columnCount}
        >
          <slot name="error">
            <span class="error">
              ${this._localize.term('loadFailed')}
              <button
                type="button"
                class=${`${cls('button')} retry`}
                aria-disabled=${this.loading ? 'true' : nothing}
                @click=${this._onRetry}
              >
                ${this._localize.term('retry')}
              </button>
            </span>
          </slot>
        </td>
      </tr>`;
    }
    if (this.loading) {
      if (this._slots.test('loading')) {
        return html`<tr class="loading-row">
          <td
            class="message"
            colspan=${columnCount}
          >
            <slot name="loading"></slot>
          </td>
        </tr>`;
      }
      const count = this.pagination.pageSize || 5;
      return Array.from(
        { length: count },
        () =>
          html`<tr
            class="placeholder-row"
            aria-hidden="true"
          >
            ${Array.from({ length: columnCount }, () => html`<td><span class="placeholder"></span></td>`)}
          </tr>`,
      );
    }
    const noResults = this._filtering && (this.dataSource ? true : this.data.length > 0);
    return html`<tr>
      <td
        class="message"
        colspan=${columnCount}
      >
        ${
          noResults
            ? html`<slot name="no-results">${this._localize.term('noResults')}</slot>`
            : html`<slot name="empty">${this._localize.term('noData')}</slot>`
        }
      </td>
    </tr>`;
  }

  private _pinAttrs(id: string, pins: ReturnType<DataTable['_pinInfo']>) {
    const pin = pins.get(id);
    return {
      side: pin?.side,
      edge: pin?.edge ? pin.side : undefined,
      style: pin
        ? `inset-inline-${pin.side}: var(--_pin-${pin.side}-${pin.index}, 0px)`
        : undefined,
    };
  }

  /**
   * The cells of a header row. TanStack fills the rows above an ungrouped
   * column with placeholders: its header spans them instead, one cell in all.
   */
  private _headerCells(groups: { headers: Header<DataTableFeatures, TData>[] }[], index: number) {
    const real = (header: Header<DataTableFeatures, TData>) => {
      let rowSpan = 1;
      while (header.isPlaceholder && header.subHeaders[0]) {
        header = header.subHeaders[0];
        rowSpan += 1;
      }
      return { header, rowSpan };
    };
    const above = new Set(
      groups.slice(0, index).flatMap((group) => group.headers.map((h) => real(h).header)),
    );
    return groups[index].headers.map(real).filter(({ header }) => !above.has(header));
  }

  /**
   * The pin of a group: the one of its outermost column, and the edge of its
   * innermost one. A group pinned in part scrolls: stuck, it would cover the next.
   */
  private _groupPinAttrs(
    header: Header<DataTableFeatures, TData>,
    pins: ReturnType<DataTable['_pinInfo']>,
  ) {
    const ids = header
      .getLeafHeaders()
      .filter((h) => h.subHeaders.length === 0)
      .map((h) => h.column.id);
    const side = pins.get(ids[0])?.side;
    if (!ids.every((id) => pins.get(id)?.side === side)) {
      return { side: undefined, edge: undefined, style: undefined };
    }
    const end = side === 'end';
    const outer = this._pinAttrs(end ? ids[ids.length - 1] : ids[0], pins);
    const inner = this._pinAttrs(end ? ids[0] : ids[ids.length - 1], pins);
    return { ...outer, edge: inner.edge };
  }

  private _renderHeader(
    header: Header<DataTableFeatures, TData>,
    pins: ReturnType<DataTable['_pinInfo']>,
    rowSpan: number,
  ) {
    const column = header.column;
    const meta = column.columnDef.meta;
    const leaf = header.subHeaders.length === 0;
    const pin = leaf ? this._pinAttrs(column.id, pins) : this._groupPinAttrs(header, pins);
    const sorted = column.getIsSorted();
    const content = html`<slot name=${`header:${column.id}`}>${this._headerContent(header)}</slot>`;
    const width =
      leaf && meta?.width ? `inline-size: ${meta.width}; min-inline-size: ${meta.width}` : '';
    const style = [width, pin.style].filter(Boolean).join('; ');
    return html`<th
      scope=${leaf ? 'col' : 'colgroup'}
      part=${sorted ? 'header-cell sorted' : 'header-cell'}
      colspan=${header.colSpan > 1 ? header.colSpan : nothing}
      rowspan=${rowSpan > 1 ? rowSpan : nothing}
      data-column-id=${column.id}
      ?data-group=${!leaf}
      data-align=${meta?.align ?? nothing}
      data-pinned=${pin.side ?? nothing}
      data-pinned-edge=${pin.edge ?? nothing}
      style=${style || nothing}
      aria-sort=${sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : nothing}
    >
      ${
        leaf && column.getCanSort()
          ? html`<button
              type="button"
              part=${sorted ? 'sort-button sorted' : 'sort-button'}
              @click=${column.getToggleSortingHandler()}
            >
              ${content}
            </button>`
          : content
      }
      ${leaf && meta?.filter ? this._renderFilter(column, meta.filter) : nothing}
    </th>`;
  }

  private _renderFilter(
    column: Column<DataTableFeatures, TData>,
    kind: NonNullable<DataTableColumnMeta['filter']>,
  ) {
    const popoverTag = staticTag('popover');
    const name = this._columnName(column.id);
    const value = column.getFilterValue();
    const active = value !== undefined;
    const id = `filter-${column.getIndex()}`;
    const trigger = (slot?: string) =>
      html`<button
        type="button"
        id=${id}
        slot=${slot ?? nothing}
        class=${`${cls('button')} filter-button`}
        data-active=${active ? '' : nothing}
        aria-label=${this._localize.term('filterColumn', name, active)}
      ></button>`;
    if (kind === 'select') return this._renderSelectFilter(column, trigger('trigger'), active);
    let control: TemplateResult;
    if (kind === 'text') {
      control = html`<input
        class="field"
        type="search"
        aria-label=${this._localize.term('filterColumn', name, false)}
        placeholder=${this._localize.term('filterContains')}
        .value=${live(typeof value === 'string' ? value : '')}
        @input=${(e: Event) => column.setFilterValue((e.target as HTMLInputElement).value || undefined)}
      />`;
    } else {
      const [min, max] = Array.isArray(value) ? (value as [unknown, unknown]) : [];
      const bounds = this.dataSource ? undefined : column.getFacetedMinMaxValues();
      const set = (index: 0 | 1) => (e: Event) => {
        const raw = (e.target as HTMLInputElement).value;
        const next: [number | undefined, number | undefined] = [
          typeof min === 'number' ? min : undefined,
          typeof max === 'number' ? max : undefined,
        ];
        next[index] = raw === '' ? undefined : Number(raw);
        column.setFilterValue(next[0] === undefined && next[1] === undefined ? undefined : next);
      };
      control = html`<div
        class="filter-range"
        role="group"
        aria-label=${this._localize.term('filterColumn', name, false)}
      >
        <input
          class="field"
          type="number"
          aria-label=${this._localize.term('rangeMinimum')}
          placeholder=${bounds?.[0] ?? nothing}
          .value=${live(typeof min === 'number' ? String(min) : '')}
          @input=${set(0)}
        />
        <input
          class="field"
          type="number"
          aria-label=${this._localize.term('rangeMaximum')}
          placeholder=${bounds?.[1] ?? nothing}
          .value=${live(typeof max === 'number' ? String(max) : '')}
          @input=${set(1)}
        />
      </div>`;
    }
    return staticHtml`${trigger()}
      <${popoverTag} for=${id} placement="bottom-start" without-arrow>
        <div class="filter-panel">
          ${control}
          <button
            type="button"
            class=${cls('button')}
            ?hidden=${!active}
            @click=${() => column.setFilterValue(undefined)}
          >
            ${this._localize.term('clear')}
          </button>
        </div>
      </${popoverTag}>`;
  }

  /** A menu of the column's values, each a checkbox item with its count. */
  private _renderSelectFilter(
    column: Column<DataTableFeatures, TData>,
    trigger: TemplateResult,
    active: boolean,
  ) {
    const dropdownTag = staticTag('dropdown');
    const itemTag = staticTag('dropdown-item');
    const facets = column.getFacetedUniqueValues();
    const options =
      column.columnDef.meta?.filterOptions ??
      // oxlint-disable-next-line unicorn/no-array-sort -- sorts a fresh copy; toSorted() needs the ES2023 lib.
      [...facets.keys()].map(String).sort((a, b) => a.localeCompare(b));
    const pickedNow = () => {
      const value = column.getFilterValue();
      return Array.isArray(value) ? value.map(String) : [];
    };
    const picked = pickedNow();
    const onSelect = (e: DropdownSelectEvent) => {
      const { item } = e;
      if (item.type !== 'checkbox') {
        column.setFilterValue(undefined);
        return;
      }
      // Read the filter again: two picks can land before the next render.
      const current = pickedNow().filter((p) => p !== item.value);
      const next = item.checked ? [...current, item.value] : current;
      column.setFilterValue(next.length ? next : undefined);
    };
    return staticHtml`<${dropdownTag} class="filter-menu" @select=${onSelect}>
      ${trigger}
      ${options.map(
        (option) => staticHtml`<${itemTag}
          class="filter-option"
          type="checkbox"
          value=${option}
          .checked=${live(picked.includes(option))}
        >
          ${option}
          ${
            facets.has(option)
              ? html`<span
                  slot="suffix"
                  class="count"
                  >${facets.get(option)}</span
                >`
              : nothing
          }
        </${itemTag}>`,
      )}
      ${active ? staticHtml`<hr /><${itemTag} value="">${this._localize.term('clear')}</${itemTag}>` : nothing}
    </${dropdownTag}>`;
  }

  /** A cell of the totals row: the column's `footer`, or its `footer:<columnId>` slot. */
  private _renderFooter(
    header: Header<DataTableFeatures, TData>,
    pins: ReturnType<DataTable['_pinInfo']>,
  ) {
    const column = header.column;
    const meta = column.columnDef.meta;
    const def = column.columnDef.footer;
    const value = (typeof def === 'function' ? def(header.getContext()) : def) as
      | TemplateResult
      | string
      | null
      | undefined;
    const pin = this._pinAttrs(column.id, pins);
    const content = html`<slot name=${`footer:${column.id}`}>${value ?? nothing}</slot>`;
    return meta?.rowHeader
      ? html`<th
          scope="row"
          part="footer-cell"
          data-align=${meta?.align ?? nothing}
          data-pinned=${pin.side ?? nothing}
          data-pinned-edge=${pin.edge ?? nothing}
          style=${pin.style || nothing}
        >
          ${content}
        </th>`
      : html`<td
          part="footer-cell"
          data-align=${meta?.align ?? nothing}
          data-pinned=${pin.side ?? nothing}
          data-pinned-edge=${pin.edge ?? nothing}
          style=${pin.style || nothing}
        >
          ${content}
        </td>`;
  }

  private _headerContent(header: Header<DataTableFeatures, TData>) {
    const def = header.column.columnDef.header;
    return typeof def === 'function' ? def(header.getContext()) : (def ?? header.column.id);
  }

  private _renderRow(
    row: DataTableRow<TData>,
    opts: {
      pins: ReturnType<DataTable['_pinInfo']>;
      expandable: boolean;
      columnCount: number;
      stickySelect: boolean;
      rowIndex: number | undefined;
    },
  ) {
    const cells = row.getVisibleCells();
    const rowHeaderCell = cells.find((cell) => cell.column.columnDef.meta?.rowHeader);
    const rowHeaderId = rowHeaderCell ? domId('row-header', row.id) : '';
    const expanded = row.getIsExpanded();
    const selected = this._selecting && row.getIsSelected();
    const current = row.id === this.currentRow;
    const names = this.rowPart?.(row);
    const part = [
      'row',
      row.depth > 0 && 'sub-row',
      selected && 'selected',
      current && 'current',
      names,
    ]
      .filter(Boolean)
      .join(' ');
    // On the cells too: a pinned one is opaque, and would hide the row's background.
    const cellPart = names ? `cell ${names}` : 'cell';
    const tr = html`<tr
      part=${part}
      data-row-id=${row.id}
      data-depth=${row.depth}
      aria-rowindex=${opts.rowIndex ?? nothing}
      aria-current=${current ? 'true' : nothing}
      data-selected=${selected ? '' : nothing}
    >
      ${this._selecting ? this._renderSelectCell(row, rowHeaderId, opts.stickySelect, cellPart) : nothing}
      ${cells.map((cell, i) =>
        this._renderCell(cell, {
          part: cellPart,
          pins: opts.pins,
          expander: opts.expandable && i === 0 ? { rowHeaderId } : undefined,
          id: cell === rowHeaderCell ? rowHeaderId : undefined,
          level: row.depth > 0 && cell === (rowHeaderCell ?? cells[0]) ? row.depth + 1 : undefined,
        }),
      )}
    </tr>`;
    if (!(this.rowDetail && expanded)) return tr;
    return html`${tr}
      <tr
        class="detail-row"
        aria-rowindex=${opts.rowIndex === undefined ? nothing : opts.rowIndex + 1}
        data-detail-for=${row.id}
      >
        <td colspan=${opts.columnCount}><slot name=${`row-detail:${row.id}`}></slot></td>
      </tr>`;
  }

  private _renderExpander(row: DataTableRow<TData>, rowHeaderId: string) {
    if (!row.getCanExpand()) return html`<span class="expander-space"></span>`;
    const expanded = row.getIsExpanded();
    const id = domId('expander', row.id);
    return html`<button
      type="button"
      class="expander"
      id=${id}
      aria-expanded=${expanded ? 'true' : 'false'}
      aria-label=${this._localize.term(expanded ? 'collapseRow' : 'expandRow')}
      aria-labelledby=${rowHeaderId ? `${id} ${rowHeaderId}` : nothing}
      @click=${row.getToggleExpandedHandler()}
    ></button>`;
  }

  private _renderCell(
    cell: Cell<DataTableFeatures, TData>,
    opts: {
      part: string;
      pins: ReturnType<DataTable['_pinInfo']>;
      expander?: { rowHeaderId: string };
      id?: string;
      /** Level of a sub-row, said in the cell that names it: the indent and the tint only show it. */
      level?: number;
    },
  ) {
    const column = cell.column;
    const meta = column.columnDef.meta;
    const def = column.columnDef.cell;
    const value = (typeof def === 'function' ? def(cell.getContext()) : def) as
      | TemplateResult
      | string
      | null
      | undefined;
    const pin = this._pinAttrs(column.id, opts.pins);
    const content = html`${
        opts.expander ? this._renderExpander(cell.row, opts.expander.rowHeaderId) : nothing
      }<slot name=${`cell:${column.id}:${cell.row.id}`}>${value ?? nothing}</slot>${
        opts.level
          ? html`<span class=${cls('visually-hidden')}>
              ${this._localize.term('rowLevel', opts.level)}</span
            >`
          : nothing
      }`;
    const attrs = {
      align: meta?.align,
      depth: opts.expander ? String(cell.row.depth) : undefined,
    };
    return meta?.rowHeader
      ? html`<th
          scope="row"
          part=${opts.part}
          id=${opts.id || nothing}
          data-align=${attrs.align ?? nothing}
          data-pinned=${pin.side ?? nothing}
          data-pinned-edge=${pin.edge ?? nothing}
          data-expander-cell=${opts.expander ? '' : nothing}
          style=${[pin.style, attrs.depth ? `--_depth: ${attrs.depth}` : ''].filter(Boolean).join('; ') || nothing}
        >
          ${content}
        </th>`
      : html`<td
          part=${opts.part}
          data-align=${attrs.align ?? nothing}
          data-pinned=${pin.side ?? nothing}
          data-pinned-edge=${pin.edge ?? nothing}
          data-expander-cell=${opts.expander ? '' : nothing}
          style=${[pin.style, attrs.depth ? `--_depth: ${attrs.depth}` : ''].filter(Boolean).join('; ') || nothing}
        >
          ${content}
        </td>`;
  }
}

// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed listeners, see segmented-control.ts.
export interface DataTable<TData extends RowData = RowData> {
  addEventListener(
    type: 'selection-change',
    listener: (this: DataTable<TData>, ev: RowSelectionChangeEvent) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener<K extends keyof GlobalEventHandlersEventMap>(
    type: K,
    listener: (this: DataTable<TData>, ev: GlobalEventHandlersEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: 'selection-change',
    listener: (this: DataTable<TData>, ev: RowSelectionChangeEvent) => unknown,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener<K extends keyof GlobalEventHandlersEventMap>(
    type: K,
    listener: (this: DataTable<TData>, ev: GlobalEventHandlersEventMap[K]) => unknown,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
