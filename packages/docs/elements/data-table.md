---
outline: deep
---

# Data table <Badge type="tip">&lt;l-data-table&gt;</Badge>

Data tables display records and let users sort, filter and select them, choose columns, expand sub-rows and page through them.

::: code-group

```html [HTML]
<l-data-table
  label="Products"
  row-key="sku"
></l-data-table>
```

```js [JS]
const table = document.querySelector('l-data-table');
table.columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } },
];
table.data = [{ sku: 'SKU-1042', name: 'Desk lamp', stock: 4210 }];
```

:::

<ElementSpec element="data-table" />

The element draws a native `<table>` styled like [`.l-table`](./table) and runs [TanStack Table](https://tanstack.com/table) (`@tanstack/table-core`) for sorting, filtering, selection, column state, sub-rows and paging. `columns` are TanStack column definitions: `accessorKey` or `accessorFn`, `header`, `cell`, `enableSorting`, `enableHiding`, `sortingFn`… plus luxen keys on `meta`. State properties and events carry TanStack's state shapes (`SortingState`, `ColumnPinningState`…). For a table you render yourself, use `.l-table`.

Type columns with TanStack's helper and the element's feature set:

```ts
import { createColumnHelper } from '@tanstack/table-core';
import type { DataTableFeatures } from 'luxen-ui/data-table';

const column = createColumnHelper<DataTableFeatures, Product>();
```

## Options

### Sorting

Every column with an accessor sorts: pressing its header sorts ascending, then descending. Set `enableSorting: false` on a column to keep it unsorted. Set `sorting` to sort from the page; `sort-change` reports the user's sort.

<DataTableBasicDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableBasicDemo.vue [Vue]
<<< @/.vitepress/components/data-table/products.js [products.js]
:::

### Sorting on the server

Add `manual-sorting` when the data arrives sorted. The table shows the sort state but keeps the rows' order: fetch the sorted rows on `sort-change` and set `data`. To hand sorting, filtering and paging to a server together, use [`dataSource`](#server-data).

```js
table.manualSorting = true;
table.addEventListener('sort-change', async (event) => {
  table.loading = true;
  table.data = await fetchProducts({ sort: event.sorting });
  table.loading = false;
});
```

### Rich cells

A child with `slot="cell:<columnId>:<rowId>"` replaces a cell's value: that is how a framework puts its own components in cells. Render children for `visibleRows` only, and again on `rows-change` (after sorting, expanding or paging). `slot="header:<columnId>"` replaces a column header. Without a framework, `cell` in the column definition returns a string or a Lit template.

<DataTableSlotsDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableSlotsDemo.vue [Vue]
:::

### Selection

Set `selectable="multiple"` for a checkbox on every row, a select-all checkbox in the header and Shift ranges, or `selectable="single"` for one row at a time. Each checkbox is named after the row's `rowHeader` cell. `selectableRows` decides which rows can be selected; `rowSelection` holds the selection and `selection-change` reports it.

<DataTableSelectionDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableSelectionDemo.vue [Vue]
:::

### Filters and search

Add `with-search` for a search field: rows show when any column contains the text. Set `filter` on a column's `meta` for a filter button in its header: `text` (contains), `select` (pick values, with their counts) or `range` (a minimum and a maximum number). `columnFilters` and `globalFilter` hold the state; `filter-change` reports it. A child with `slot="no-results"` replaces "No results".

<DataTableFiltersDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableFiltersDemo.vue [Vue]
:::

### Columns

Add `column-manager` for a Columns button that lets users show, hide and reorder columns (with move buttons). On a column's `meta`, `hidden: true` hides it until the user shows it, `pinned: 'start'` or `'end'` keeps it on screen while the table scrolls sideways, and `width` sets its width. `column-change` reports the user's choices; `persist-key="products"` keeps them in `localStorage`. The state is also in `columnVisibility`, `columnOrder` and `columnPinning`.

<DataTableColumnsDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableColumnsDemo.vue [Vue]
:::

### Sub-rows

Set `sub-rows-key` to the property holding a record's sub-records. A button in the first column expands and collapses them; `expanded` holds the state and `expand-change` reports it.

<DataTableSubRowsDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableSubRowsDemo.vue [Vue]
:::

### Detail rows

Add `row-detail`: every row expands to a full-width row holding its `row-detail:<rowId>` child.

<DataTableDetailDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableDetailDemo.vue [Vue]
:::

### Pages

Set `page-size` to show one page of rows, with a pager under the table. Sorting and filtering apply to every row, not only the page on screen. `page-change` reports the page. Add `without-pager` to turn pages from your own controls, through the TanStack API on `table` (`nextPage()`, `setPageIndex()`…).

<DataTablePagingDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTablePagingDemo.vue [Vue]
:::

### Show more

Add `show-more` with `page-size`: a Show more button under the table adds a page of rows instead of replacing them. Set `--max-height` for the header to stick while the rows scroll. `scrollToRow(id)` shows enough rows, scrolls to one and marks it as the current row.

<DataTableShowMoreDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableShowMoreDemo.vue [Vue]
:::

### Server data

Set `dataSource` to a function that loads one page from your API. It receives the sort, column filters, search and page, and a signal aborted when a newer request replaces it; it resolves to `{ rows, total }`. The table calls it again when the user sorts, filters or turns a page (after a pause in typing for the search), shows `loading` meanwhile, and fires `data-error` when it rejects. `reload()` loads again. Give `select` filters their choices in `meta.filterOptions`.

<DataTableServerDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableServerDemo.vue [Vue]
:::

### Loading and empty

Add `loading` while data loads: the table is marked busy and shows placeholder rows until it has data. With no data, the table says "No data"; a child with `slot="empty"` says something else.

<DataTableStatesDemo />

::: details Code
::: code-group
<<< @/.vitepress/components/DataTableStatesDemo.vue [Vue]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Table roles exposed', Description: 'A native `<table>`: `<th scope=&quot;col&quot;>` heads each column, and the `meta.rowHeader` column gives each row its `<th scope=&quot;row&quot;>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.6), [RGAA 5.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.7)' },
  { Check: 'Sort state exposed', Description: 'Sortable headers hold a native `<button>`; `aria-sort` marks the sorted `<th>` only', Note: 'As in the [APG sortable table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Sort change announced', Description: 'A live region says the column and the direction after each sort', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Row checkboxes named after their row', Description: 'Each checkbox reads “Select” and the row header (Select SKU-1042); the select-all checkbox is partly checked when some rows are', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Selection count announced', Description: 'A polite live region says how many rows are selected', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Expand state exposed', Description: 'Expand buttons carry `aria-expanded` and are named after their row (Expand SKU-1042)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Active filters named', Description: 'A filter button reads “Filter” and the column, plus “(active)” while it filters', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Row position exposed', Description: 'When a page shows, `aria-rowcount` on the table and `aria-rowindex` on each row tell where it sits among all rows', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Page change announced', Description: 'The pager’s “Page 2 of 6” is a polite live region', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Focus ring on keyboard focus', Description: 'Every button, checkbox and field shows the Luxen focus ring through `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Focus kept on move and pager buttons', Description: 'At the end of the list they turn `aria-disabled` instead of `disabled`, so focus stays on them', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Every control reachable with Tab', Description: 'Sort, expand, filter, select, move and page controls are native buttons, checkboxes and fields', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Columns reorder without dragging', Description: 'The column manager moves a column with its move up and move down buttons', WCAG: '[WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)' },
  { Check: 'Unsorted glyph contrast passes', Description: 'The direction glyph of an unsorted column uses the tertiary text color, above 3:1 against the surface in both schemes', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: '24px minimum target', Description: 'The expand, filter and move buttons take at least 24×24px', WCAG: '[WCAG 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced), [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'The expand chevron and the loading placeholders stop animating under `prefers-reduced-motion`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Name the table', Description: 'Set `label`, or add a `caption` child', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.4](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.4)' },
  { Check: 'Mark the row header column', Description: 'Set `meta: { rowHeader: true }` on the column that identifies a record', Note: 'Checkboxes and expand buttons take their name from it', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.7)' },
  { Check: 'Name columns with a non-text header', Description: 'Give them `meta.label`', Note: 'The column manager, the filter buttons and the sort announcement use it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves through the toolbar, the header controls, then the controls in each row' },
  { Key: 'Enter', Description: 'Sorts by the focused header, expands or collapses the focused row, or opens the focused filter' },
  { Key: 'Space', Description: 'Same as Enter; checks or unchecks the focused checkbox' },
  { Key: 'Shift + Space', Description: 'Selects every row between the last checked one and the focused one' },
  { Key: 'Escape', Description: 'Closes an open filter or the column manager' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/data-table';
```

:::

### Attributes & Properties

<ApiTable element="data-table" section="properties" />

### Methods

<ApiTable element="data-table" section="methods" />

### Events

<ApiTable element="data-table" section="events" />

### Slots

<ApiTable element="data-table" section="slots" />

### CSS parts

<ApiTable element="data-table" section="cssParts" />

### CSS custom properties

<ApiTable element="data-table" section="cssProperties" />
