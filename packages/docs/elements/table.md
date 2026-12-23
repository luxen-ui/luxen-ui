---
description: 'Lets readers look up and compare values across records, with totals, striped rows and sortable columns. A native HTML <table> styled with CSS.'
outline: deep
---

<script setup>
import basic from '../.vitepress/examples/table/Basic.html?raw'
import sizes from '../.vitepress/examples/table/Sizes.html?raw'
import sortable from '../.vitepress/examples/table/Sortable.html?raw'
import striped from '../.vitepress/examples/table/Striped.html?raw'
import scroller from '../.vitepress/examples/table/Scroller.html?raw'
import invoices from '../.vitepress/examples/table/Invoices.html?raw'
import empty from '../.vitepress/examples/table/Empty.html?raw'
</script>

# Table <Badge type="tip">&lt;table&gt;</Badge>

Lets readers look up and compare values across records.

<ElementSpec element="table" />

| You need                                                  | Use                              |
| --------------------------------------------------------- | -------------------------------- |
| Rows you write in HTML or render on the server            | `.l-table`, CSS only             |
| Filters, selection, pages, or columns users can rearrange | [`<l-data-table>`](./data-table) |

## Options

### Basic

Add `class="l-table"` to a `<table>`, then:

- **Name**: a `<caption>`. With `caption-side: bottom`, move its space to the other side: `class="caption-bottom pt-2 pb-0"`.
- **Headers**: `<th scope="col">` on each column, and on each row the `<th scope="row">` that identifies it.
- **Figures**: `data-align="end"` on the header and cells of the column. Digits are tabular across the table, so they line up.
- **Totals**: a `<tfoot>`, set apart by a stronger rule.
- **Groups**: several `<tbody>` elements.

The header, on one or several rows, sticks to the top of its scroll container.

<ComponentWrapper :html="basic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/table/Basic.html [HTML]
:::

### Sizes

Add `data-size="sm"` or `data-size="lg"`. Rows follow the control size scale, so an `.l-button` of the same `data-size` fits a row. A row is a minimum height: content taller than it grows the row.

<ComponentWrapper :html="sizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/table/Sizes.html [HTML]
:::

### Striped rows

Set `--row-stripe-color` on the table to tint every other row, which helps the eye follow a row across a wide table. Hide a row with the `hidden` attribute, not a CSS class: it then stays out of the count, and out of the rules between rows.

<ComponentWrapper :html="striped" />

::: details Code
::: code-group
<<< @/.vitepress/examples/table/Striped.html [HTML]
:::

### Sortable columns

Put a `<button>` in each sortable header, and `aria-sort="ascending"` or `"descending"` on the sorted one. The stylesheet shows the state written in the markup; it does not reorder rows.

- **Server sort**: a link to the sorted URL instead of the button (`<a href="?sort=-sku">`).
- **Unsortable column**: `disabled` on the button of a column the current query cannot sort by, or `aria-disabled="true"` to keep it reachable by keyboard.
- **Other actions** in a header: an `.l-button`, which keeps its own look.

<ComponentWrapper :html="sortable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/table/Sortable.html [HTML]
:::

### Wide or long table

Wrap the table in a `<div class="l-table-scroller">`: it scrolls inside its frame, and the page does not. Set `max-block-size` on it to scroll the rows under the header.

<ComponentWrapper :html="scroller" />

::: details Code
::: code-group
<<< @/.vitepress/examples/table/Scroller.html [HTML]
:::

## Examples

### Invoices

A status, an action and an amount on each row, with the total below.

<ComponentWrapper :html="invoices" />

::: details Code
::: code-group
<<< @/.vitepress/examples/table/Invoices.html [HTML]
:::

### Empty table

Keep the header, and say what will show in one cell across the columns.

<ComponentWrapper :html="empty" />

::: details Code
::: code-group
<<< @/.vitepress/examples/table/Empty.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'Sort buttons, sort links and `.l-table-scroller` draw a 2px outline in `--l-focus-ring-color` on `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Focused control kept clear of the header', Description: 'In `.l-table-scroller`, `scroll-padding-block-start` is the height of a one-row header at the table’s `data-size`', WCAG: '[WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum)' },
  { Check: '24px minimum target', Description: 'A sort button is 28px tall at every size', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Wide table fits a 320px-wide page', Description: 'A table in `.l-table-scroller` scrolls inside it, not with the page', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)', Details: 'reflow' },
  { Check: 'Text contrast passes', Description: 'Header and cell text are at least 4.5:1 on the table background, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Sort direction shown by shape', Description: 'An unsorted column shows two chevrons, a sorted one a single arrow pointing up or down', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Unsorted glyph contrast passes', Description: 'The glyph of an unsorted column uses the tertiary text color, above 3:1 on the header fill in light and dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Sort glyph visible in forced-colors mode', Description: 'The glyph, a CSS mask, is repainted in the system text color of its button or link', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Name the table', Description: 'Add a `<caption>` (visible or `.l-visually-hidden`) or an `aria-label`', Note: 'A screen reader announces it on entering the table and in its list of tables', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.4](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.4)' },
  { Check: 'Mark up column and row headers', Description: 'Use `<th scope=&quot;col&quot;>` for column headers and `<th scope=&quot;row&quot;>` for the cell that identifies each row', Note: 'A screen reader then announces the column and the record with every cell', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.6), [RGAA 5.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.7)' },
  { Check: 'Link cells to headers in a complex table', Description: 'When a header covers only part of a row or column, such as a second level of headers, give it an `id` and no `scope`, and list the `id` of each header in the `headers` of its cells', Note: 'HTML also has `scope=&quot;colgroup&quot;` and `&quot;rowgroup&quot;`, but RGAA asks for `id` and `headers` here', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.7)' },
  { Check: 'Summarize a complex table', Description: 'Say in the `<caption>` how such a table is organized', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 5.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#5.1)' },
  { Check: 'Set `aria-sort` on the sorted `<th>` only', Description: '`ascending` or `descending`; the other headers take no `aria-sort`', Note: 'It is announced with the header', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Sort with a native `<button>`', Description: 'Put it inside the header, or use a link when the server sorts', Note: 'As in the [APG sortable table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Make the scroll container focusable', Description: 'Give `.l-table-scroller` `tabindex=&quot;0&quot;`, `role=&quot;region&quot;` and the table’s name', Note: 'A keyboard user scrolls with the arrow keys, which need focus inside the scrolling area', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)', Details: 'scroll', Code: 'region' },
  { Check: 'Keep focus clear of a taller header', Description: 'With several header rows, a custom `--row-height`, or a scroll container of your own, set its `scroll-padding-block-start` to the height of the header', Note: 'A control reached with Shift + Tab is otherwise scrolled under the header, hidden', WCAG: '[WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum)', Code: 'padding' },
]">

<template #reflow>

[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow) exempts content that needs two dimensions to be understood, and names data tables: the table may scroll sideways. The rest of the page may not, so the scroll stays inside the container.

</template>

<template #scroll>

A scrolling area that holds no link or button is not keyboard-focusable in every browser. Chrome makes it focusable by itself [since version 132](https://developer.chrome.com/blog/keyboard-focusable-scrollers), but gives it no role and no name; [MDN’s advice](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow#accessibility) is the three attributes above.

</template>

<template #region>

```html
<div
  class="l-table-scroller"
  tabindex="0"
  role="region"
  aria-label="Products"
>
  <!-- the table -->
</div>
```

</template>

<template #padding>

```css
.l-table-scroller {
  /* Two rows of the default size: 2 × (36px + 2 × 4px). */
  scroll-padding-block-start: 5.5rem;
}
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves through the header controls, then the controls in each row' },
  { Key: 'Enter', Description: 'Activates the focused header button or link' },
  { Key: 'Space', Description: 'Activates the focused header button' },
  { Key: 'Arrow keys', Description: 'Scroll the table when its scroll container has focus' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/table';
```

:::

### Attributes & Properties

<ApiTable element="table" section="attributes" />

### CSS classes

<ApiTable element="table" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--background-color', target: 'tbody tr:nth-child(1) th', side: 'start' },
  { property: '--row-stripe-color', target: 'tbody tr:nth-child(2) th', side: 'start' },
  { property: '--divider-color', target: 'tbody tr:nth-child(2) th', side: 'start', at: 'bottom-start' },
  { property: '--row-height', target: 'tbody tr:nth-child(4) th', side: 'start' },
  { property: '--header-background-color', target: 'thead th:last-child', side: 'end', at: 'top-end', x: 0.97, y: 0.12 },
  { property: '--header-color', target: 'thead th:last-child', side: 'end', at: 'text-end' },
  { property: '--border-radius', target: ':scope', side: 'end', at: 'bottom-end' },
  { property: '--border-color', target: ':scope', side: 'end', at: 'bottom', x: 0.85, dy: 18 },
]">
<table class="l-table [--row-stripe-color:light-dark(var(--l-color-bg-fill-neutral-subtle),var(--l-color-bg-fill-neutral-soft))]" aria-label="Stock"><thead><tr><th scope="col">Product</th><th scope="col" data-align="end">In stock</th></tr></thead><tbody><tr><th scope="row">Desk lamp</th><td data-align="end">4,210</td></tr><tr><th scope="row">Office chair</th><td data-align="end">12,004</td></tr><tr><th scope="row">Bookshelf</th><td data-align="end">87</td></tr><tr><th scope="row">Monitor arm</th><td data-align="end">1,302</td></tr><tr><th scope="row">Filing cabinet</th><td data-align="end">640</td></tr></tbody></table>
</CssPropertiesFigure>

<ApiTable element="table" section="cssProperties" />
