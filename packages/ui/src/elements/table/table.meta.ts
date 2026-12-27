/*
 * Metadata sidecar for the table (CSS-only, styled via `.l-table` on a native
 * `<table>`). The JSDoc below is the single source of truth for its reference
 * docs and the generated skill, read by the `native-meta` CEM plugin and emitted
 * into dist/metadata/table.json.
 *
 * Keep this in sync with src/elements/table/table.css.
 */

/**
 * @summary Tables let readers look up and compare values across records.
 *
 * @nativeElement table
 * @selector .l-table
 *
 * @cssClass .l-table - Applied to the `<table>`. Name it with a `<caption>` (visible or `.l-visually-hidden`) or `aria-label`; head the columns with `<th scope="col">` and each row with the `<th scope="row">` that identifies it.
 * @cssClass .l-table-scroller - Applied to a `<div>` around a table wider or taller than its place: it scrolls the table and carries the frame, so the page does not scroll sideways. It reads `--border-color` and `--border-radius`; set them on it rather than on the table. Give it `tabindex="0"`, `role="region"` and the table's name, and a `max-block-size` to scroll the rows under the header.
 *
 * @attribute data-size - sm | lg — Row height, on the control size scale: a control of the same size fits a row. Default `md`.
 * @attribute data-align - start | center | end — On a column's `<th>` and `<td>`s: aligns the column. Use `end` for figures; digits are tabular across the table, so they line up. A sort button in an `end` header puts its glyph before the label, keeping the label flush with the figures.
 * @attribute aria-sort - ascending | descending — On the sorted column's `<th>`, which holds a `<button>` (or a link, when the server sorts): shows the direction. A button with `disabled` or `aria-disabled="true"` marks a column the current query cannot sort by; an `.l-button` in a header is another action and keeps its own look.
 *
 * @cssproperty [--row-height=calc(var(--l-size-control-md) + 2 * var(--l-spacing-1))] - Minimum row height; content taller than it grows the row.
 * @cssproperty [--background-color=var(--l-color-bg-surface)] - Background of the rows.
 * @cssproperty [--divider-color=var(--l-color-divider)] - Rules between rows. The stronger rule above the totals uses `--l-color-border`.
 * @cssproperty [--border-color=var(--l-color-border)] - Border around the table and rule under the header. Set it to `transparent`, with `--border-radius: 0`, for a table without a frame.
 * @cssproperty [--border-radius=var(--l-radius-lg)] - Corner radius of the frame.
 * @cssproperty [--header-background-color=var(--l-color-bg-fill-neutral-soft)] - Fill of the header rows, opaque so the sticky header covers the rows scrolling under it.
 * @cssproperty [--header-text-color=var(--l-color-text-secondary)] - Text color of the column titles.
 * @cssproperty [--row-background-color-hover=var(--l-color-bg-state-hover)] - Tint of the body row under the pointer.
 * @cssproperty [--row-stripe-color] - Tint of every other body row. Unset, the rows stay plain; hidden rows are left out of the count.
 *
 * @example Basic
 * <table class="l-table">
 *   <caption>Products</caption>
 *   <thead>
 *     <tr>
 *       <th scope="col">SKU</th>
 *       <th scope="col">Name</th>
 *       <th scope="col" data-align="end">In stock</th>
 *     </tr>
 *   </thead>
 *   <tbody>
 *     <tr>
 *       <th scope="row">SKU-1042</th>
 *       <td>Desk lamp</td>
 *       <td data-align="end">4,210</td>
 *     </tr>
 *   </tbody>
 * </table>
 *
 * @example Sortable
 * <table class="l-table">
 *   <caption>Products</caption>
 *   <thead>
 *     <tr>
 *       <th scope="col" aria-sort="ascending"><button type="button">SKU</button></th>
 *       <th scope="col"><button type="button">Name</button></th>
 *     </tr>
 *   </thead>
 *   <tbody>
 *     <tr>
 *       <th scope="row">SKU-1042</th>
 *       <td>Desk lamp</td>
 *     </tr>
 *   </tbody>
 * </table>
 */
// JSDoc-only metadata carrier — the CEM analyzer reads the doc comment above; the
// class body is intentionally empty.
// oxlint-disable-next-line typescript/no-extraneous-class
export class TableMeta {}
