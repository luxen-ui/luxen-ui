// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS import below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { userEvent } from './support/user-event.js';
import { deepActiveElement } from './support/a11y.js';
import { waitUntil } from './support/timing.js';
// The design tokens: sizes, spacing and the checkbox skin resolve against them,
// as on a real page (the table's own CSS lives in its shadow root).
import '../../src/css/preset.css';
import '../../src/html/elements/data-table/index.js';
import {
  DataTable,
  type DataTableColumn,
  type DataTableRow,
} from '../../src/html/elements/data-table/data-table.js';

interface Product {
  sku: string;
  name: string;
  stock: number;
  status: 'active' | 'archived';
  variants?: Product[];
}

const PRODUCTS: Product[] = [
  { sku: 'SKU-2087', name: 'Office chair', stock: 12004, status: 'active' },
  { sku: 'SKU-1042', name: 'Desk lamp', stock: 4210, status: 'archived' },
  { sku: 'SKU-3310', name: 'Bookshelf', stock: 87, status: 'active' },
];

const COLUMNS: DataTableColumn<Product>[] = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } },
  { accessorKey: 'status', header: 'Status', enableSorting: false },
];

/** 30 products, SKU-001 … SKU-030, for paging. */
const MANY: Product[] = Array.from({ length: 30 }, (_, i) => ({
  sku: `SKU-${String(i + 1).padStart(3, '0')}`,
  name: `Product ${i + 1}`,
  stock: (i * 37) % 100,
  status: 'active',
}));

type Init = Partial<DataTable<Product>> & Record<string, unknown>;

let el: DataTable<Product>;

beforeEach(() => localStorage.clear());
afterEach(() => {
  el?.remove();
  localStorage.clear();
});

async function settle() {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

async function mount(init: Init = {}, children = '') {
  el?.remove();
  el = new DataTable<Product>();
  el.label = 'Products';
  el.rowKey = 'sku';
  el.data = PRODUCTS;
  el.columns = COLUMNS;
  Object.assign(el, init);
  el.innerHTML = children;
  document.body.append(el);
  await settle();
  return el;
}

/** What a framework does: render a slotted cell for each visible row, and only those. */
function renderStatusSlots(rows: readonly DataTableRow<Product>[]) {
  for (const old of el.querySelectorAll('[slot^="cell:status:"]')) old.remove();
  for (const row of rows) {
    const badge = document.createElement('span');
    badge.slot = `cell:status:${row.id}`;
    badge.textContent = row.original.status === 'active' ? 'On sale' : 'Retired';
    el.append(badge);
  }
}

/** Row headers in the order a user reads them. */
async function rowHeaders() {
  const cells = await page.getByRole('rowheader').elements();
  return cells.map((cell: Element) => cell.textContent?.trim());
}

/** Column headers in the order a user reads them. */
async function columnHeaders() {
  const cells = await page.getByRole('columnheader').elements();
  return cells.map((cell: Element) => cell.textContent?.trim());
}

const shadow = () => el.shadowRoot!;

describe('Records render in a native table', () => {
  it('exposes a named table with column and row headers', async () => {
    await mount();

    expect(await page.getByRole('table', { name: 'Products' }).query()).toBeTruthy();
    expect(await columnHeaders()).toEqual(['SKU', 'Name', 'In stock', 'Status']);
    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-1042', 'SKU-3310']);
  });

  it('shows the accessor value of a cell as text', async () => {
    await mount();

    expect(await page.getByRole('cell', { name: 'Desk lamp' }).query()).toBeTruthy();
  });

  it('is named by a slotted caption', async () => {
    await mount({ label: '' }, '<span slot="caption">Stock</span>');

    expect(await page.getByRole('table', { name: 'Stock' }).query()).toBeTruthy();
  });

  it('renders the cell template of a column definition', async () => {
    await mount({
      columns: [
        ...COLUMNS.slice(0, 2),
        {
          accessorKey: 'stock',
          header: 'In stock',
          cell: (ctx) => `${ctx.getValue<number>()} units`,
        },
      ],
    });

    expect(await page.getByRole('cell', { name: '87 units' }).query()).toBeTruthy();
  });
});

describe('A framework renders rich cell content through slots', () => {
  it('places slotted content in the cell of its row and column', async () => {
    await mount();
    renderStatusSlots(el.visibleRows);
    await settle();

    const row = page.getByRole('row', { name: /SKU-1042/ });
    expect(await row.getByRole('cell', { name: 'Retired' }).query()).toBeTruthy();
    // The accessor value is the slot's fallback: replaced, not shown as well.
    expect(await row.getByRole('cell', { name: 'archived' }).query()).toBeNull();
  });

  it('announces the rows on screen so only their slots get rendered', async () => {
    const seen: string[][] = [];
    el = new DataTable<Product>();
    el.rowKey = 'sku';
    el.addEventListener('rows-change', (event) => seen.push(event.rows.map((row) => row.id)));
    el.data = PRODUCTS;
    el.columns = COLUMNS;
    document.body.append(el);
    await settle();

    expect(seen).toEqual([['SKU-2087', 'SKU-1042', 'SKU-3310']]);
  });

  it('replaces a header with slotted content', async () => {
    await mount({}, '<span slot="header:stock">Units on hand</span>');

    expect(await page.getByRole('button', { name: 'Units on hand' }).query()).toBeTruthy();
  });
});

describe('A user sorts by a column', () => {
  it('reorders the rows ascending, then descending', async () => {
    await mount();

    await userEvent.click(page.getByRole('button', { name: 'SKU' }));
    await settle();
    expect(await rowHeaders()).toEqual(['SKU-1042', 'SKU-2087', 'SKU-3310']);

    await userEvent.click(page.getByRole('button', { name: 'SKU' }));
    await settle();
    expect(await rowHeaders()).toEqual(['SKU-3310', 'SKU-2087', 'SKU-1042']);
  });

  it('starts a figure column ascending too', async () => {
    await mount();

    await userEvent.click(page.getByRole('button', { name: 'In stock' }));
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-3310', 'SKU-1042', 'SKU-2087']);
  });

  it('marks the sorted column with aria-sort', async () => {
    await mount();

    await userEvent.click(page.getByRole('button', { name: 'Name' }));
    await settle();

    const th = (await page.getByRole('columnheader', { name: 'Name' }).element()) as HTMLElement;
    expect(th.getAttribute('aria-sort')).toBe('ascending');
  });

  it('offers no sort button on a column that cannot sort', async () => {
    await mount();

    expect(await page.getByRole('button', { name: 'Status' }).query()).toBeNull();
  });

  it('keeps slotted content with its row after sorting', async () => {
    await mount();
    el.addEventListener('rows-change', (event) =>
      renderStatusSlots(event.rows as readonly DataTableRow<Product>[]),
    );
    renderStatusSlots(el.visibleRows);

    await userEvent.click(page.getByRole('button', { name: 'SKU' }));
    await settle();

    const first = page.getByRole('row', { name: /SKU-1042/ });
    expect(await first.getByRole('cell', { name: 'Retired' }).query()).toBeTruthy();
    const rows = await page.getByRole('row').elements();
    expect(rows[1]?.textContent).toContain('SKU-1042');
  });

  it('reports the new sort in a sort-change event', async () => {
    await mount();
    const sorts: unknown[] = [];
    el.addEventListener('sort-change', (event) => sorts.push(event.sorting));

    await userEvent.click(page.getByRole('button', { name: 'In stock' }));
    await settle();

    expect(sorts).toEqual([[{ id: 'stock', desc: false }]]);
  });

  it('takes a sort set by the page', async () => {
    await mount({ sorting: [{ id: 'name', desc: true }] });

    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-1042', 'SKU-3310']);
    await mount({ sorting: [{ id: 'name', desc: false }] });
    expect(await rowHeaders()).toEqual(['SKU-3310', 'SKU-1042', 'SKU-2087']);
  });

  it('leaves the order to the page with manual-sorting', async () => {
    await mount({ manualSorting: true });
    el.addEventListener('sort-change', (event) => {
      // The page sorts (a server would) and hands the rows back.
      const [sku1042, sku2087, sku3310] = [PRODUCTS[1], PRODUCTS[0], PRODUCTS[2]];
      el.data = event.sorting[0]?.desc ? [sku3310, sku2087] : [sku1042, sku2087];
    });

    await userEvent.click(page.getByRole('button', { name: 'SKU' }));
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-1042', 'SKU-2087']);
    const th = (await page.getByRole('columnheader', { name: 'SKU' }).element()) as HTMLElement;
    expect(th.getAttribute('aria-sort')).toBe('ascending');
  });
});

describe('Columns can be hidden, reordered and pinned', () => {
  it('hides a column whose meta says hidden', async () => {
    await mount({
      columns: [
        ...COLUMNS,
        { accessorKey: 'name', id: 'notes', header: 'Notes', meta: { hidden: true } },
      ],
    });

    expect(await columnHeaders()).toEqual(['SKU', 'Name', 'In stock', 'Status']);
  });

  it('follows columnVisibility and columnOrder set by the page', async () => {
    await mount({
      columnVisibility: { status: false },
      columnOrder: ['name', 'sku', 'stock', 'status'],
    });

    expect(await columnHeaders()).toEqual(['Name', 'SKU', 'In stock']);
  });

  it('pins columns to the start edge and keeps them in place while scrolling sideways', async () => {
    await mount({
      columns: [
        { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true, width: '16rem' } },
        { accessorKey: 'name', header: 'Name', meta: { width: '16rem' } },
        { accessorKey: 'stock', header: 'In stock', meta: { align: 'end', width: '16rem' } },
        { accessorKey: 'status', header: 'Status', meta: { pinned: 'start', width: '16rem' } },
      ],
    });
    el.style.cssText = 'display: block; inline-size: 24rem';
    await settle();

    expect(await columnHeaders()).toEqual(['Status', 'SKU', 'Name', 'In stock']);
    const scroller = shadow().querySelector<HTMLElement>('.scroller')!;
    // Body cells: header cells stick anyway (the sticky header).
    const row = shadow().querySelector<HTMLTableRowElement>('tr[data-row-id="SKU-1042"]')!;
    const status = row.cells[0];
    const sku = row.cells[1];
    const before = status.getBoundingClientRect().left;
    scroller.scrollLeft = 200;
    await waitUntil(() => scroller.scrollLeft > 0);

    expect(Math.round(status.getBoundingClientRect().left)).toBe(Math.round(before));
    expect(sku.getBoundingClientRect().left).toBeLessThan(before + status.offsetWidth);
  });

  it('offsets a second pinned column by the width of the first', async () => {
    await mount({ columnPinning: { start: ['sku', 'name'], end: [] } });
    const sku = shadow().querySelector<HTMLElement>('th[data-column-id="sku"]')!;
    const name = shadow().querySelector<HTMLElement>('th[data-column-id="name"]')!;

    expect(parseFloat(getComputedStyle(name).insetInlineStart)).toBeCloseTo(
      sku.getBoundingClientRect().width,
      1,
    );
  });
});

describe('The column manager lets a user choose columns', () => {
  async function openManager() {
    await userEvent.click(page.getByRole('button', { name: 'Columns' }));
    await settle();
  }

  it('hides a column when its box is unchecked, and reports it', async () => {
    await mount({ columnManager: true });
    const changes: unknown[] = [];
    el.addEventListener('column-change', (event) => changes.push(event.columnVisibility));
    await openManager();

    await userEvent.click(page.getByRole('checkbox', { name: 'Name' }));
    await settle();

    expect(await columnHeaders()).toEqual(['SKU', 'In stock', 'Status']);
    expect(changes).toEqual([{ name: false }]);
  });

  it('moves a column with its move buttons, keeping focus on the button', async () => {
    await mount({ columnManager: true });
    await openManager();

    await userEvent.click(page.getByRole('button', { name: 'Move Status up' }));
    await settle();

    expect(await columnHeaders()).toEqual(['SKU', 'Name', 'Status', 'In stock']);
    expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Move Status up');
  });

  it('marks the first column’s move up button as unavailable', async () => {
    await mount({ columnManager: true });
    await openManager();

    const up = (await page.getByRole('button', { name: 'Move SKU up' }).element()) as HTMLElement;
    expect(up.getAttribute('aria-disabled')).toBe('true');
  });

  it('remembers the choice under persist-key across page loads', async () => {
    await mount({ columnManager: true, persistKey: 'products-columns' });
    await openManager();
    await userEvent.click(page.getByRole('checkbox', { name: 'Status' }));
    await settle();
    el.remove();

    await mount({ persistKey: 'products-columns' });

    expect(await columnHeaders()).toEqual(['SKU', 'Name', 'In stock']);
  });

  it('resets the columns to their definitions', async () => {
    await mount({ columnManager: true, columnVisibility: { name: false } });
    await openManager();

    await userEvent.click(page.getByRole('button', { name: 'Reset columns' }));
    await settle();

    expect(await columnHeaders()).toEqual(['SKU', 'Name', 'In stock', 'Status']);
  });
});

describe('Rows with sub-rows expand and collapse', () => {
  const NESTED: Product[] = [
    {
      ...PRODUCTS[0],
      variants: [
        { sku: 'SKU-2087-B', name: 'Office chair, black', stock: 9000, status: 'active' },
        { sku: 'SKU-2087-G', name: 'Office chair, grey', stock: 3004, status: 'active' },
      ],
    },
    PRODUCTS[1],
  ];

  it('shows sub-rows under their parent when expanded', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants' });
    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-1042']);

    await userEvent.click(page.getByRole('button', { name: 'Expand SKU-2087' }));
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-2087-B', 'SKU-2087-G', 'SKU-1042']);
    const toggle = await page.getByRole('button', { name: 'Collapse SKU-2087' }).element();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('indents sub-rows by their depth', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', expanded: true });

    const parent = shadow().querySelector<HTMLElement>('tr[data-row-id="SKU-2087"] > th')!;
    const childCell = shadow().querySelector<HTMLElement>('tr[data-row-id="SKU-2087-B"] > th')!;
    expect(parseFloat(getComputedStyle(childCell).paddingInlineStart)).toBeGreaterThan(
      parseFloat(getComputedStyle(parent).paddingInlineStart),
    );
  });

  it('reports expansion in an expand-change event', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants' });
    const changes: unknown[] = [];
    el.addEventListener('expand-change', (event) => changes.push(event.expanded));

    await userEvent.click(page.getByRole('button', { name: 'Expand SKU-2087' }));

    expect(changes).toEqual([{ 'SKU-2087': true }]);
  });

  it('shows a detail row with row-detail', async () => {
    await mount({ rowDetail: true }, '<p slot="row-detail:SKU-1042">Reorder from Acme</p>');
    const detail = el.querySelector('p')!;
    expect(detail.checkVisibility()).toBe(false);

    await userEvent.click(page.getByRole('button', { name: 'Expand SKU-1042' }));
    await settle();

    expect(detail.checkVisibility()).toBe(true);
    const detailRow = detail.assignedSlot?.closest('tr');
    expect(detailRow?.previousElementSibling?.getAttribute('data-row-id')).toBe('SKU-1042');
  });
});

describe('Empty and loading tables say so', () => {
  it('says there is no data', async () => {
    await mount({ data: [] });

    expect(await page.getByRole('cell', { name: 'No data' }).query()).toBeTruthy();
  });

  it('shows a slotted empty message', async () => {
    await mount({ data: [] }, '<span slot="empty">No products yet</span>');

    expect(await page.getByRole('cell', { name: 'No products yet' }).query()).toBeTruthy();
  });

  it('marks the table busy and draws placeholder rows while loading', async () => {
    await mount({ data: [], loading: true });

    const table = (await page.getByRole('table').element()) as HTMLElement;
    expect(table.getAttribute('aria-busy')).toBe('true');
    expect(shadow().querySelectorAll('tr.placeholder-row').length).toBeGreaterThan(0);
    expect(await page.getByRole('cell', { name: 'No data' }).query()).toBeNull();
  });
});

describe('Long tables page their rows', () => {
  it('shows one page of rows with page-size, and turns pages through the table API', async () => {
    await mount({ data: MANY, pageSize: 10 });
    const pages: unknown[] = [];
    el.addEventListener('page-change', (event) => pages.push(event.pagination));

    expect((await rowHeaders()).length).toBe(10);
    el.table.nextPage();
    await settle();

    expect((await rowHeaders())[0]).toBe('SKU-011');
    expect(pages).toEqual([{ pageIndex: 1, pageSize: 10 }]);
  });

  it('sorts every row, not only the page on screen', async () => {
    await mount({ data: MANY, pageSize: 10 });

    await userEvent.click(page.getByRole('button', { name: 'SKU' }));
    await userEvent.click(page.getByRole('button', { name: 'SKU' }));
    await settle();

    expect((await rowHeaders())[0]).toBe('SKU-030');
  });

  it('tells assistive tech how many rows there are and where each one sits', async () => {
    await mount({ data: MANY, pageSize: 10 });
    el.table.nextPage();
    await settle();

    const table = (await page.getByRole('table').element()) as HTMLElement;
    expect(table.getAttribute('aria-rowcount')).toBe('31');
    const firstRow = shadow().querySelector('tbody > tr')!;
    expect(firstRow.getAttribute('aria-rowindex')).toBe('12');
  });

  it('adds a page of rows with show more, until every row shows', async () => {
    await mount({ data: MANY, pageSize: 20, showMore: true });
    expect((await rowHeaders()).length).toBe(20);

    await userEvent.click(page.getByRole('button', { name: 'Show more' }));
    await settle();

    expect((await rowHeaders()).length).toBe(30);
    expect(await page.getByRole('button', { name: 'Show more' }).query()).toBeNull();
    // The button is gone: focus stays in the table rather than falling to the page.
    expect(deepActiveElement()?.tagName).toBe('TABLE');
  });
});

describe('The page brings a row into view', () => {
  it('turns to the row’s page, scrolls to it and marks it current', async () => {
    await mount({ data: MANY, pageSize: 10 });

    const found = await el.scrollToRow('SKU-025');
    await settle();

    expect(found).toBe(true);
    const row = shadow().querySelector('tr[data-row-id="SKU-025"]')!;
    expect(row.getAttribute('aria-current')).toBe('true');
    expect(el.currentRow).toBe('SKU-025');
  });

  it('shows enough rows to reach it in show more mode', async () => {
    await mount({ data: MANY, pageSize: 10, showMore: true });

    await el.scrollToRow('SKU-025');
    await settle();

    expect((await rowHeaders()).length).toBe(30);
  });

  it('scrolls the row into a scrolling table', async () => {
    await mount({ data: MANY });
    el.style.setProperty('--max-height', '10rem');
    await settle();

    await el.scrollToRow('SKU-030');
    const scroller = shadow().querySelector<HTMLElement>('.scroller')!;
    await waitUntil(() => scroller.scrollTop > 0);
    const row = shadow().querySelector('tr[data-row-id="SKU-030"]')!.getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    expect(row.bottom).toBeLessThanOrEqual(box.bottom + 1);
  });

  it('expands the parents of a sub-row', async () => {
    await mount({
      data: [{ ...PRODUCTS[0], variants: [{ ...PRODUCTS[1], sku: 'SKU-2087-B' }] }],
      subRowsKey: 'variants',
    });

    expect(await el.scrollToRow('SKU-2087-B')).toBe(true);
    expect(await rowHeaders()).toContain('SKU-2087-B');
  });

  it('resolves to false for an unknown row', async () => {
    await mount();

    expect(await el.scrollToRow('nope')).toBe(false);
  });
});

describe('Users select rows', () => {
  it('selects a row with its checkbox, named after the row, and reports it', async () => {
    await mount({ selectable: 'multiple' });
    const changes: unknown[] = [];
    el.addEventListener('selection-change', (event) => changes.push(event.rowSelection));

    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-1042' }));
    await settle();

    expect(changes).toEqual([{ 'SKU-1042': true }]);
    const box = (await page
      .getByRole('checkbox', { name: 'Select SKU-1042' })
      .element()) as HTMLInputElement;
    expect(box.checked).toBe(true);
  });

  it('selects every row from the header checkbox, partly checked in between', async () => {
    await mount({ selectable: 'multiple' });
    const all = (await page
      .getByRole('checkbox', { name: 'Select all rows' })
      .element()) as HTMLInputElement;

    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-2087' }));
    await settle();
    expect(all.indeterminate).toBe(true);

    await userEvent.click(all);
    await settle();
    expect(el.rowSelection).toEqual({ 'SKU-1042': true, 'SKU-2087': true, 'SKU-3310': true });
    expect(all.checked).toBe(true);
  });

  it('selects a range with Shift', async () => {
    await mount({ selectable: 'multiple' });

    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-2087' }));
    await userEvent.keyboard('{Shift>}');
    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-3310' }));
    await userEvent.keyboard('{/Shift}');
    await settle();

    expect(el.rowSelection).toEqual({ 'SKU-1042': true, 'SKU-2087': true, 'SKU-3310': true });
  });

  it('keeps one row selected in single mode', async () => {
    await mount({ selectable: 'single' });

    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-2087' }));
    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-1042' }));
    await settle();

    expect(el.rowSelection).toEqual({ 'SKU-1042': true });
    expect(await page.getByRole('checkbox', { name: 'Select all rows' }).query()).toBeNull();
  });

  it('disables the checkbox of a row that cannot be selected', async () => {
    await mount({
      selectable: 'multiple',
      selectableRows: (row) => row.original.status === 'active',
    });

    const box = (await page
      .getByRole('checkbox', { name: 'Select SKU-1042' })
      .element()) as HTMLInputElement;
    expect(box.disabled).toBe(true);
  });

  it('announces how many rows are selected', async () => {
    await mount({ selectable: 'multiple' });

    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-1042' }));
    const live = shadow().querySelector('[aria-live="polite"]')!;
    await waitUntil(() => (live.textContent ?? '').trim() !== '');

    expect(live.textContent?.trim()).toBe('1 row selected');
  });
});

describe('Users filter and search rows', () => {
  const FILTERED: DataTableColumn<Product>[] = [
    { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
    { accessorKey: 'name', header: 'Name', meta: { filter: 'text' } },
    { accessorKey: 'stock', header: 'In stock', meta: { align: 'end', filter: 'range' } },
    { accessorKey: 'status', header: 'Status', meta: { filter: 'select' } },
  ];

  async function openFilter(name: string) {
    await userEvent.click(page.getByRole('button', { name: `Filter ${name}` }));
    await settle();
  }

  it('keeps the rows containing the search text', async () => {
    await mount({ withSearch: true });
    const changes: string[] = [];
    el.addEventListener('filter-change', (event) => changes.push(event.globalFilter));

    await userEvent.type(page.getByRole('searchbox', { name: 'Search' }), 'lamp');
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-1042']);
    expect(changes[changes.length - 1]).toBe('lamp');
  });

  it('says so when nothing matches', async () => {
    await mount({ withSearch: true });

    await userEvent.type(page.getByRole('searchbox', { name: 'Search' }), 'sofa');
    await settle();

    expect(await page.getByRole('cell', { name: 'No results' }).query()).toBeTruthy();
  });

  it('filters a column by text from its header', async () => {
    await mount({ columns: FILTERED });
    await openFilter('Name');

    await userEvent.type(page.getByRole('searchbox', { name: 'Filter Name' }), 'chair');
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-2087']);
    expect(await page.getByRole('button', { name: 'Filter Name (active)' }).query()).toBeTruthy();
  });

  it('filters a column by picked values, with counts', async () => {
    await mount({ columns: FILTERED });
    await openFilter('Status');

    const archived = page.getByRole('checkbox', { name: /archived/ });
    expect((await archived.element()).closest('label')?.textContent).toContain('1');
    await userEvent.click(archived);
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-1042']);
    expect(el.columnFilters).toEqual([{ id: 'status', value: ['archived'] }]);
  });

  it('filters a column by a number range', async () => {
    await mount({ columns: FILTERED });
    await openFilter('In stock');

    await userEvent.type(page.getByRole('spinbutton', { name: 'Minimum' }), '1000');
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-1042']);
  });

  it('clears a column filter', async () => {
    await mount({ columns: FILTERED, columnFilters: [{ id: 'name', value: 'lamp' }] });
    await openFilter('Name (active)');

    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle();

    expect((await rowHeaders()).length).toBe(3);
  });
});

describe('The built-in pager turns pages', () => {
  it('moves to the next and previous page', async () => {
    await mount({ data: MANY, pageSize: 10 });
    const nav = page.getByRole('navigation', { name: 'Pagination' });
    expect(await nav.getByText('Page 1 of 3').query()).toBeTruthy();

    await userEvent.click(nav.getByRole('button', { name: 'Next' }));
    await settle();
    expect((await rowHeaders())[0]).toBe('SKU-011');
    expect(await nav.getByText('Page 2 of 3').query()).toBeTruthy();

    await userEvent.click(nav.getByRole('button', { name: 'Previous' }));
    await settle();
    expect((await rowHeaders())[0]).toBe('SKU-001');
  });

  it('keeps focus on Next when it reaches the last page', async () => {
    await mount({ data: MANY, pageSize: 10 });
    const next = page.getByRole('button', { name: 'Next' });

    await userEvent.click(next);
    await userEvent.click(next);
    await settle();

    expect((await next.element()).getAttribute('aria-disabled')).toBe('true');
    expect(deepActiveElement()?.textContent?.trim()).toBe('Next');
  });

  it('is left out with without-pager', async () => {
    await mount({ data: MANY, pageSize: 10, withoutPager: true });

    expect(await page.getByRole('navigation', { name: 'Pagination' }).query()).toBeNull();
  });
});

describe('A server provides the rows', () => {
  type Request = Parameters<NonNullable<DataTable<Product>['dataSource']>>[0];

  function server() {
    const requests: Request[] = [];
    const dataSource = async (request: Request) => {
      requests.push(request);
      await new Promise((r) => setTimeout(r, 10));
      let rows = MANY.filter((p) => p.name.includes(request.globalFilter));
      if (request.sorting[0]?.desc) rows = rows.map((_, i) => rows[rows.length - 1 - i]);
      const { pageIndex, pageSize } = request.pagination;
      return {
        rows: pageSize ? rows.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize) : rows,
        total: rows.length,
      };
    };
    return { requests, dataSource };
  }

  it('loads the first page and counts every row', async () => {
    const { requests, dataSource } = server();
    await mount({ data: [], dataSource, pageSize: 10 });
    await waitUntil(() => !el.loading && el.visibleRows.length > 0);
    await settle();

    expect((await rowHeaders()).length).toBe(10);
    expect(requests[0]?.pagination).toEqual({ pageIndex: 0, pageSize: 10 });
    expect(await page.getByText('Page 1 of 3').query()).toBeTruthy();
  });

  it('asks the server again on sort, and aborts the request it replaces', async () => {
    const { requests, dataSource } = server();
    await mount({ data: [], dataSource, pageSize: 10 });
    await waitUntil(() => el.visibleRows.length > 0);

    await userEvent.click(page.getByRole('button', { name: 'SKU' }));
    await userEvent.click(page.getByRole('button', { name: 'SKU' }));
    await waitUntil(() => requests.length >= 3 && !el.loading);
    await settle();

    expect(requests[1]?.signal.aborted).toBe(true);
    expect(requests[requests.length - 1]?.sorting).toEqual([{ id: 'sku', desc: true }]);
    expect((await rowHeaders())[0]).toBe('SKU-030');
  });

  it('waits for a pause in typing before searching', async () => {
    const { requests, dataSource } = server();
    await mount({ data: [], dataSource, withSearch: true });
    await waitUntil(() => el.visibleRows.length > 0);
    const before = requests.length;

    await userEvent.type(page.getByRole('searchbox', { name: 'Search' }), 'Product 3');
    await waitUntil(() => requests.length > before && !el.loading, 3000);
    await settle();

    expect(requests.length).toBe(before + 1);
    expect(requests[requests.length - 1]?.globalFilter).toBe('Product 3');
  });

  it('reports a failed request', async () => {
    const errors: unknown[] = [];
    el = new DataTable<Product>();
    el.addEventListener('data-error', (event) => errors.push(event.error));
    el.columns = COLUMNS;
    el.dataSource = () => Promise.reject(new Error('offline'));
    document.body.append(el);
    await waitUntil(() => errors.length > 0);

    expect((errors[0] as Error).message).toBe('offline');
    expect(el.loading).toBe(false);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('keeps native table semantics: table, columnheader, rowheader, cell (WCAG 1.3.1 / RGAA 5.4)', async () => {
      await mount();

      expect(await page.getByRole('table', { name: 'Products' }).query()).toBeTruthy();
      expect((await page.getByRole('columnheader').elements()).length).toBe(4);
      expect((await page.getByRole('rowheader').elements()).length).toBe(3);
      expect(await page.getByRole('grid').query()).toBeNull();
    });

    it('names each expand button after its row (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount({ rowDetail: true });

      expect(await page.getByRole('button', { name: 'Expand SKU-2087' }).query()).toBeTruthy();
      expect(await page.getByRole('button', { name: 'Expand SKU-1042' }).query()).toBeTruthy();
    });

    it('announces a new sort in a live region (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount();

      await userEvent.click(page.getByRole('button', { name: 'In stock' }));
      const live = shadow().querySelector('[aria-live]')!;
      await waitUntil(() => (live.textContent ?? '').trim() !== '');

      expect(live.textContent?.trim()).toBe('Sorted by In stock, ascending');
    });
  });

  describe('Keyboard interaction (APG sortable table)', () => {
    it('selects a range with Shift + Space (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount({ selectable: 'multiple' });

      await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-2087' }));
      await userEvent.tab();
      await userEvent.tab();
      expect(deepActiveElement()?.getAttribute('id')).toBe('select-SKU-3310');
      await userEvent.keyboard('{Shift>} {/Shift}');
      await settle();

      expect(el.rowSelection).toEqual({ 'SKU-1042': true, 'SKU-2087': true, 'SKU-3310': true });
    });

    it('sorts with Enter and Space on a header button (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount();

      await userEvent.tab();
      expect(deepActiveElement()?.textContent?.trim()).toBe('SKU');
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(await rowHeaders()).toEqual(['SKU-1042', 'SKU-2087', 'SKU-3310']);

      await userEvent.keyboard(' ');
      await settle();
      expect(await rowHeaders()).toEqual(['SKU-3310', 'SKU-2087', 'SKU-1042']);
    });
  });

  describe('Focus management', () => {
    it('keeps focus on the sort button after sorting (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount();

      await userEvent.click(page.getByRole('button', { name: 'Name' }));
      await settle();

      expect(deepActiveElement()?.textContent?.trim()).toBe('Name');
    });

    it('reaches header buttons, then expand buttons, in reading order (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount({ rowDetail: true });

      const names: string[] = [];
      for (let i = 0; i < 4; i++) {
        // oxlint-disable-next-line eslint/no-await-in-loop -- each Tab depends on the previous focus.
        await userEvent.tab();
        const active = deepActiveElement() as HTMLElement;
        names.push(active.getAttribute('aria-label') ?? active.textContent?.trim() ?? '');
      }
      expect(names).toEqual(['SKU', 'Name', 'In stock', 'Expand']);
    });
  });
});
