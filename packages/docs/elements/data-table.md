---
description: 'Shows records in a table users can sort, filter, search, page and select, with totals, sub-rows, detail rows and server data. A custom element for any framework.'
outline: deep
---

# Data table <Badge type="tip">&lt;l-data-table&gt;</Badge>

Shows records in a table that users can sort, filter and select.

<ElementSpec
  element="data-table"
  :built-on="[{ id: 'tanstack-table', name: 'TanStack Table v9', href: 'https://tanstack.com/table/v9' }]"
/>

## Options

### Sorting

Every column with an accessor sorts: pressing its header sorts ascending, then descending. One column sorts at a time: pressing another header replaces the sort. Set `enableSorting: false` on a column to keep it unsorted. Set `sorting` to sort from the page; `sort-change` reports the user's sort.

<ComponentWrapper vertical>
  <DataTableBasicDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableBasicDemo.vue [Vue]
<<< @/.vitepress/examples/data-table/products.js [products.js]
:::

### Filters and search

Add `with-search` for a search field: rows show when a visible column contains the text, whatever the case and the accents. It looks at a column's value, not at the text `cell` makes of it. A match in a sub-row opens its parent. Set `filter` on a column's `meta` for a filter button in its header: `text` (contains), `select` (pick values, with their counts) or `range` (a minimum and a maximum number). `columnFilters` and `globalFilter` hold the state; `filter-change` reports it. A child with `slot="no-results"` replaces "No results": below, it repeats the search, lists the active filters with a button to remove each, and clears them all with `table.setGlobalFilter()` and `table.setColumnFilters()`.

<ComponentWrapper vertical>
  <DataTableFiltersDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableFiltersDemo.vue [Vue]
:::

### Pages

Set `page-size` to show one page of rows, with a pager under the table. Sorting and filtering apply to every row, not only the page on screen. `page-change` reports the page. `pager` sets what turns pages:

- `pages` (default): the pager under the table.
- `show-more`: a Show more button that adds a page of rows rather than replacing them.
- `none`: nothing; turn pages from your own controls, through the TanStack API on `table` (`nextPage()`, `setPageIndex()`…).

New `data` keeps the page; a new sort, filter or search goes back to the first one.

<ComponentWrapper vertical>
  <DataTablePagingDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTablePagingDemo.vue [Vue]
:::

### Show more

Set `pager="show-more"`, and `--max-height` so the header sticks while the rows scroll. `scrollToRow(id)` shows the row with this id, adding or turning pages as needed, and marks it as the current row.

<ComponentWrapper vertical>
  <DataTableMoreDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableMoreDemo.vue [Vue]
:::

### Selection

Set `selection="multiple"` for a checkbox on every row, a select-all checkbox in the header and Shift ranges. Each checkbox is named after the row's `rowHeader` cell. `selectableRows` decides which rows can be selected; `rowSelection` holds the selection and `selection-change` reports it.

<ComponentWrapper vertical>
  <DataTableSelectionDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableSelectionDemo.vue [Vue]
:::

### Single selection

Set `selection="single"`: selecting a row deselects the previous one. Set `rowSelection` to a map of row ids to start with a row selected.

<ComponentWrapper vertical>
  <DataTableSingleSelectionDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableSingleSelectionDemo.vue [Vue]
:::

### Totals

Set `footer` on a column to add a totals row under the rows:

- **Value**: a string, or a function that gets the table. Sum `table.getFilteredRowModel().rows` for every row the filters keep, on every page.
- **Name**: the footer of the `rowHeader` column names the row ("Total").
- **Rich content**: a `footer:<columnId>` slot, in place of the column's footer.
- **Server data**: the table holds the loaded page only, so take the total from your server.

<ComponentWrapper vertical>
  <DataTableTotalsDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableTotalsDemo.vue [Vue]
<<< @/.vitepress/examples/data-table/products.js [products.js]
:::

### Striped rows

Set `--row-stripe-color` on the element to tint every other row, which helps the eye follow a row across a wide table. Detail rows are left out of the count.

<ComponentWrapper vertical>
  <DataTableStripedDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableStripedDemo.vue [Vue]
<<< @/.vitepress/examples/data-table/products.js [products.js]
:::

### Row style from its data

Set `rowPart` to a function that gets a row and returns a name, or nothing: style the rows that take it with `::part(cell <name>)`. Use an opaque background, or the rows show through pinned cells as the table scrolls sideways.

<ComponentWrapper vertical>
  <DataTableRowPartDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/low-stock.css [CSS]
<<< @/.vitepress/examples/data-table/DataTableRowPartDemo.vue [Vue]
<<< @/.vitepress/examples/data-table/products.js [products.js]
:::

### Rich cells

A child with `slot="cell:<columnId>:<rowId>"` replaces a cell's value: that is how a framework puts its own components in cells. Each cell is a named `<slot>` in the shadow root; the name has three parts:

- `cell`: a body cell. `header:<columnId>` replaces a column header.
- `<columnId>`: the column's `accessorKey`, or its `id`.
- `<rowId>`: the row's `row-key` value.

With `row-key="sku"`, this badge fills the Status cell of the row whose `sku` is `SKU-1112`:

```html
<l-badge slot="cell:status:SKU-1112">Archived</l-badge>
```

Render one child per row in `visibleRows`, and again on `rows-change` (after sorting, expanding, paging or a new `data`): a row off the page has no slot, so its child shows nowhere. Without a framework, `cell` in the column definition returns a string or a Lit template. The [Inventory](#inventory) example fills every column this way.

<ComponentWrapper vertical>
  <DataTableSlotsDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableSlotsDemo.vue [Vue]
:::

### Columns

Add `with-column-manager` for a Columns button that lets users show, hide and reorder columns (with move buttons). On a column's `meta`, `hidden: true` hides it until the user shows it, `pinned: 'start'` or `'end'` keeps it on screen while the table scrolls sideways, and `width` sets its width. `column-change` reports the user's choices; `persist-key="products"` keeps them in `localStorage`. The state is also in `columnVisibility`, `columnOrder` and `columnPinning`.

<ComponentWrapper vertical>
  <DataTableColumnsDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableColumnsDemo.vue [Vue]
:::

### Grouped columns

Give a column definition `columns` instead of an `accessorKey`: its `header` spans them.

<ComponentWrapper vertical>
  <DataTableGroupsDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableGroupsDemo.vue [Vue]
:::

### Sub-rows

Set `sub-rows-key` to the property holding a record's sub-records. A button in the first column expands and collapses them; `expanded` holds the state and `expand-change` reports it. Each level steps in on a tinted ground: `--sub-row-indent` sets the step, `--sub-row-background-color` the tint.

<ComponentWrapper vertical>
  <DataTableSubRowsDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableSubRowsDemo.vue [Vue]
:::

### Detail rows

Add `row-detail`: every row expands to a full-width row holding its `row-detail:<rowId>` child.

<ComponentWrapper vertical>
  <DataTableDetailDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableDetailDemo.vue [Vue]
:::

### Loading and empty

Add `loading` while data loads: the table is marked busy and shows placeholder rows until it has data. With no data, the table says "No data"; a child with `slot="empty"` replaces it, with an action that fills the table.

<ComponentWrapper vertical>
  <DataTableStatesDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableStatesDemo.vue [Vue]
:::

### Server data

Set `dataSource` to a function that loads one page from your API. It receives the sort, column filters, search and page, and a signal aborted when a newer request replaces it; it resolves to `{ rows, total }`. The table calls it again when the user sorts, filters or turns a page (after a pause in typing for the search), and shows `loading` meanwhile. `reload()` loads again. Give `select` filters their choices in `meta.filterOptions`.

<ComponentWrapper vertical>
  <DataTableServerDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableServerDemo.vue [Vue]
:::

### Failed requests

When `dataSource` rejects, a message and a Try again button stand in place of the rows. A child with `slot="error"` replaces them; call `reload()` from it.

<ComponentWrapper vertical>
  <DataTableErrorDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableErrorDemo.vue [Vue]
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

### Custom styles

Restyle the table from outside with CSS custom properties, and reach further with CSS parts:

- `--border-color`, `--border-radius`: the frame around the table.
- `--header-background-color`, `--header-text-color`: the header row.
- `--background-color`, `--divider-color`, `--row-background-color-hover`: the rows, their rules and the hovered row.
- `--row-stripe-color`: every other row, unset by default. Detail rows stay out of the count.
- `::part(header-cell)`, `::part(sort-button)`, `::part(row)`, `::part(cell)`: fonts, letter case, any other property. `sorted`, `sub-row`, `selected` and `current` name the states: `::part(sort-button sorted)`, `::part(row selected)`.

Set the CSS custom properties on `l-data-table` itself (a class, a selector), not on a container: the element ignores values set above it, and keeps its own away from the content of its cells, so a badge in a cell keeps its border.

<ComponentWrapper vertical>
  <DataTableThemeDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableThemeDemo.vue [Vue]
<<< @/.vitepress/examples/data-table/midnight.css [CSS]
:::

### TypeScript

TanStack's `createColumnHelper` checks each column against your records: a key that is not a field is an error, and `cell` receives the field's type. Install `@tanstack/table-core` in your project to import it. Give it `DataTableFeatures`, the TanStack features the element turns on, and your record type.

```ts
import { createColumnHelper } from '@tanstack/table-core';
import type { DataTable, DataTableFeatures } from 'luxen-ui/data-table';

interface Product {
  sku: string;
  name: string;
  stock: number;
}

const column = createColumnHelper<DataTableFeatures, Product>();

const table = document.querySelector<DataTable<Product>>('l-data-table')!;
table.columns = [
  column.accessor('sku', { header: 'SKU', meta: { rowHeader: true } }),
  column.accessor('name', { header: 'Name' }),
  column.accessor('stock', {
    header: 'In stock',
    meta: { align: 'end' },
    cell: (ctx) => ctx.getValue().toLocaleString('en-US'),
  }),
];
```

### How it works

Built with [TanStack Table Core v9](https://tanstack.com/table/v9): `columns` take TanStack column definitions, with Luxen options on `meta`.

<DataTableArchitectureFigure>
Your app talks to the element only: it sets properties, fills cell slots and listens to events. The element keeps TanStack's state in step with its properties and draws the rows TanStack computes.
</DataTableArchitectureFigure>

## Examples

### Inventory

Every cell is a slot filled with Luxen elements: an `l-avatar` and two lines for the product, an `l-badge` with your own color for the warehouse, a `.l-progress` gauge, a two-line date, and the row's actions (a restock button with an `l-tooltip`, an `l-dropdown` menu) in a column pinned to the end. The `header:<columnId>` slots put an icon before the Warehouse, Stock and Restocked titles, inside their sort buttons.

- **Write back**: an action replaces `data` (`data = data.map(…)`); the table does not see an array changed in place.
- **Name per row**: each control names its row (`aria-label="Actions for Desk lamp"`), so a screen reader never hears ten identical "Actions" buttons.
- **Decorative avatar**: `aria-hidden="true"` on it, since the product name follows.

<ComponentWrapper vertical>
  <DataTableInventoryDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/data-table/DataTableInventoryDemo.vue [Vue]
<<< @/.vitepress/examples/data-table/inventory.css [CSS]
:::

## Accessibility

### APG patterns

<ApgPattern :data="[
  { Pattern: '[Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/)', Description: 'A native `<table>` with sort buttons in its headers and `aria-sort` on the sorted one, as in the [APG sortable table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)' },
  { Pattern: '[Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)', Description: 'A `select` filter is a button that opens a menu of values' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Table roles exposed', Description: 'A native `<table>`: `<th scope=&quot;col&quot;>` heads each column, and the `meta.rowHeader` column gives each row its `<th scope=&quot;row&quot;>`. A header over several columns is a `<th scope=&quot;colgroup&quot;>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.6), [RGAA 5.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.7)' },
  { Category: 'Roles and names', Check: 'Sort state exposed', Description: 'Sortable headers hold a native `<button>`; `aria-sort` marks the sorted `<th>` only', Note: 'As in the [APG sortable table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Row checkboxes named after their row', Description: 'Each checkbox reads “Select” and the row header (Select SKU-1042); the select-all checkbox is partly checked when some rows are', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Expand state exposed', Description: 'Expand buttons carry `aria-expanded` and are named after their row (Expand SKU-1042)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Active filters named', Description: 'A filter button reads “Filter” and the column, plus “(active)” while it filters', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Picked values exposed', Description: 'A `select` filter opens an [`l-dropdown`](./dropdown) menu named after its button; each value is a `menuitemcheckbox` whose `aria-checked` follows the filter', Note: 'As in the [APG menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Row position exposed', Description: 'When a page shows, `aria-rowcount` on the table and `aria-rowindex` on each row tell where it sits among all rows', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Category: 'Roles and names', Check: 'Sub-row level exposed', Description: 'The row header of a sub-row ends with its level, in visually hidden text (SKU-2087-B level 2)', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'Every button, checkbox and field shows the Luxen focus ring through `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept on move and pager buttons', Description: 'At the end of the list they turn `aria-disabled` instead of `disabled`, so focus stays on them', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Every control reachable with Tab', Description: 'Sort, expand, filter, select, move and page controls are native buttons, checkboxes and fields; the values of a `select` filter are reached with the arrow keys', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Scroll area reachable by keyboard', Description: 'When the table scrolls, its container takes `tabindex=&quot;0&quot;` and `role=&quot;region&quot;` with the table’s name, so the arrow keys scroll it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Focus clear of the sticky parts', Description: 'A control that takes keyboard focus scrolls out from under the sticky header and the pinned columns', WCAG: '[WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum)' },
  { Category: 'Motion', Check: 'Sort change announced', Description: 'A live region says the column and the direction after each sort', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Selection count announced', Description: 'A polite live region says how many rows are selected', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Results, loading and errors announced', Description: 'A polite live region says how many rows a search or a filter leaves, a load that lasts over half a second, and a request that failed', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Page change announced', Description: 'The pager’s “Page 2 of 6” is a polite live region', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'The expand chevron, the loading placeholders and the columns moved in the column manager stop animating under `prefers-reduced-motion`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Pointer', Check: 'Columns reorder without dragging', Description: 'The column manager moves a column with its move up and move down buttons', WCAG: '[WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)' },
  { Category: 'Pointer', Check: '24px minimum target', Description: 'The expand, filter and move buttons take at least 24×24px', WCAG: '[WCAG 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced), [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Unsorted glyph contrast passes', Description: 'The direction glyph of an unsorted column uses the tertiary text color, above 3:1 against the header fill in both schemes', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Icons visible in forced-colors mode', Description: 'The expand, filter, move and sort glyphs, CSS masks, are repainted in the system text color of a button; the current row takes an outline', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Name the table', Description: 'Set `label`, or add a `caption` child', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.4](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.4)' },
  { Check: 'Mark the row header column', Description: 'Set `meta: { rowHeader: true }` on the column that identifies a record', Note: 'Checkboxes and expand buttons take their name from it', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.7)' },
  { Check: 'Name columns with a non-text header', Description: 'Give them `meta.label`', Note: 'The column manager, the filter buttons and the sort announcement use it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Say in a cell what a row color means', Description: 'With `rowPart`, write it as text too, such as “Low stock”', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves through the toolbar, the header controls, then the controls in each row' },
  { Key: 'Enter', Description: 'Sorts by the focused header, expands or collapses the focused row, or opens the focused filter. In a `select` filter, checks the focused value and closes the menu' },
  { Key: 'Space', Description: 'Same as Enter; checks or unchecks the focused checkbox. In a `select` filter, checks the focused value and keeps the menu open' },
  { Key: 'ArrowDown', Description: 'On a `select` filter button, opens its menu on the first value. In the menu, moves to the next value' },
  { Key: 'ArrowUp', Description: 'On a `select` filter button, opens its menu on the last value. In the menu, moves to the previous value' },
  { Key: 'Shift + Space', Description: 'Selects every row between the last checked one and the focused one' },
  { Key: 'Arrow keys', Description: 'Scroll the table when its scroll area has focus' },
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

### Column `meta`

The keys Luxen adds to a TanStack column definition, on `meta`:

<ApiTable :data="[
  { Property: 'align', Type: '`start | center | end`', Default: '`start`', Description: 'Alignment of the column. Use `end` for figures' },
  { Property: 'rowHeader', Type: '`boolean`', Default: '`false`', Description: 'The column that identifies a record: its cells are row headers, and name the checkboxes and the expand buttons' },
  { Property: 'label', Type: '`string`', Default: 'The `header`, when it is a string', Description: 'Name of the column in the column manager, the filter buttons and the announcements' },
  { Property: 'hidden', Type: '`boolean`', Default: '`false`', Description: 'Hidden until the user shows it, or `columnVisibility` says otherwise' },
  { Property: 'pinned', Type: '`start | end`', Default: '—', Description: 'Stays at this edge while the table scrolls sideways, until `columnPinning` says otherwise' },
  { Property: 'width', Type: '`string`', Default: '—', Description: 'Width of the column, any CSS length. Longer content that cannot wrap widens it' },
  { Property: 'filter', Type: '`text | select | range`', Default: '—', Description: 'Filter in the column header: contains a text, one of several values, or between two numbers' },
  { Property: 'filterOptions', Type: '`string[]`', Default: 'The values of the column', Description: 'Choices of a `select` filter. Needed with `dataSource`' },
]" />

### Methods

<ApiTable element="data-table" section="methods" />

### Events

<ApiTable element="data-table" section="events" />

### Slots

<ApiTable element="data-table" section="slots" />

### CSS parts

<ApiTable element="data-table" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--sub-row-indent', target: 'tbody tr:nth-child(3) .expander-space', side: 'start' },
  { property: '--sub-row-background-color', target: 'tbody tr:nth-child(3) th', side: 'start', y: 0.75 },
  { property: '--border-radius', target: '.scroller', side: 'start', at: 'bottom-start' },
  { property: '--border-color', target: '.scroller', side: 'start', at: 'bottom', x: 0.1, dy: 18 },
  { property: '--header-background-color', target: 'thead th:last-child', side: 'end', at: 'top-end', x: 0.97, y: 0.12 },
  { property: '--header-text-color', target: 'thead th:last-child button', side: 'end', at: 'text-end' },
  { property: '--background-color', target: 'tbody tr:nth-child(1) td', side: 'end' },
  { property: '--row-stripe-color', target: 'tbody tr:nth-child(2) td', side: 'end' },
  { property: '--divider-color', target: 'tbody tr:nth-child(2) td', side: 'end', at: 'bottom-end' },
  { property: '--row-height', target: 'tbody tr:nth-child(4) td', side: 'end' },
]">
<l-data-table label="Stock" row-key="sku" sub-rows-key="variants" :columns.prop="[{ accessorKey: 'name', header: 'Product', meta: { rowHeader: true } }, { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } }]" :data.prop="[{ sku: 'SKU-1042', name: 'Desk lamp', stock: '4,210' }, { sku: 'SKU-2087', name: 'Office chair', stock: '12,004', variants: [{ sku: 'SKU-2087-B', name: 'Black', stock: '9,000' }] }, { sku: 'SKU-3310', name: 'Bookshelf', stock: '87' }]" :expanded.prop="{ 'SKU-2087': true }" class="w-64 [--row-stripe-color:var(--l-color-bg-fill-neutral-subtle)]"></l-data-table>
</CssPropertiesFigure>

<ApiTable element="data-table" section="cssProperties" />
