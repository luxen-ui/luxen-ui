import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-data-table renders a native <table> in its shadow root (APG table +
// sortable table). Records and columns are JS properties, so every state sets
// them in `setup`. The a11y-critical surfaces: the table name, column and row
// headers, `aria-sort` on the sorted header, the expand buttons' names and
// `aria-expanded`, `aria-rowcount`/`aria-rowindex` when only a page shows, the
// column manager's checkboxes and move buttons, and the empty/loading rows.

interface Product {
  sku: string;
  name: string;
  stock: number;
  variants?: Product[];
}

const PRODUCTS: Product[] = [
  {
    sku: 'SKU-2087',
    name: 'Office chair',
    stock: 12004,
    variants: [{ sku: 'SKU-2087-B', name: 'Office chair, black', stock: 9000 }],
  },
  { sku: 'SKU-1042', name: 'Desk lamp', stock: 4210 },
  { sku: 'SKU-3310', name: 'Bookshelf', stock: 87 },
];

const COLUMNS = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } },
];

const FILTERED = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true, filter: 'select' } },
  { accessorKey: 'name', header: 'Name', meta: { filter: 'text' } },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end', filter: 'range' } },
];

function openPopover(index: number) {
  return async (host: HTMLElement) => {
    const table = host.querySelector('l-data-table') as Table;
    const popover = table.shadowRoot!.querySelectorAll('l-popover')[index] as Table;
    popover.open = true;
    await popover.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
  };
}

type Table = HTMLElement & Record<string, unknown> & { updateComplete: Promise<unknown> };

function setUp(props: Record<string, unknown>) {
  return async (host: HTMLElement) => {
    const table = host.querySelector('l-data-table') as Table;
    Object.assign(table, { rowKey: 'sku', data: PRODUCTS, columns: COLUMNS, ...props });
    await table.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    await table.updateComplete;
  };
}

const HTML = '<l-data-table label="Products"></l-data-table>';

export default defineA11yFixture({
  name: 'data-table',
  states: {
    sorted: { html: HTML, setup: setUp({ sorting: [{ id: 'stock', desc: true }] }) },
    caption: {
      html: '<l-data-table><span slot="caption">Products</span></l-data-table>',
      setup: setUp({}),
    },
    subRowsExpanded: {
      html: HTML,
      setup: setUp({ subRowsKey: 'variants', expanded: { 'SKU-2087': true } }),
    },
    rowDetail: {
      html: `<l-data-table label="Products"><p slot="row-detail:SKU-1042">Reorder from Acme</p></l-data-table>`,
      setup: setUp({ rowDetail: true, expanded: { 'SKU-1042': true } }),
    },
    paged: { html: HTML, setup: setUp({ pageSize: 2, currentRow: 'SKU-1042' }) },
    showMore: { html: HTML, setup: setUp({ pageSize: 2, showMore: true }) },
    pinned: {
      html: HTML,
      setup: setUp({ columnPinning: { start: ['sku'], end: ['stock'] } }),
    },
    columnManagerOpen: {
      html: HTML,
      setup: async (host) => {
        await setUp({ columnManager: true })(host);
        const table = host.querySelector('l-data-table') as Table;
        const popover = table.shadowRoot!.querySelector('l-popover') as Table;
        popover.open = true;
        await popover.updateComplete;
        await new Promise((r) => setTimeout(r, 0));
      },
    },
    selectedMultiple: {
      html: HTML,
      setup: setUp({ selectable: 'multiple', rowSelection: { 'SKU-1042': true } }),
    },
    selectedSingle: {
      html: HTML,
      setup: setUp({ selectable: 'single', rowSelection: { 'SKU-1042': true } }),
    },
    search: { html: HTML, setup: setUp({ withSearch: true, globalFilter: 'lamp' }) },
    noResults: { html: HTML, setup: setUp({ withSearch: true, globalFilter: 'sofa' }) },
    filterSelectOpen: {
      html: HTML,
      setup: async (host) => {
        await setUp({ columns: FILTERED, columnFilters: [{ id: 'sku', value: ['SKU-1042'] }] })(
          host,
        );
        await openPopover(0)(host);
      },
    },
    filterTextOpen: {
      html: HTML,
      setup: async (host) => {
        await setUp({ columns: FILTERED })(host);
        await openPopover(1)(host);
      },
    },
    filterRangeOpen: {
      html: HTML,
      setup: async (host) => {
        await setUp({ columns: FILTERED })(host);
        await openPopover(2)(host);
      },
    },
    pager: { html: HTML, setup: setUp({ pageSize: 1, pagination: { pageIndex: 1, pageSize: 1 } }) },
    empty: { html: HTML, setup: setUp({ data: [] }) },
    loading: { html: HTML, setup: setUp({ data: [], loading: true }) },
  },
});
