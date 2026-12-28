// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS import below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { tabInto, userEvent } from './support/user-event.js';
import { deepActiveElement } from './support/a11y.js';
import { waitUntil } from './support/timing.js';
import { waitForEvent } from './support/events.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
// The design tokens: sizes, spacing and the checkbox skin resolve against them,
// as on a real page (the table's own CSS lives in its shadow root).
import '../../src/css/preset.css';
import '../../src/elements/data-table/index.js';
import {
  DataTable,
  type DataTableColumn,
  type DataTableRow,
} from '../../src/elements/data-table/data-table.js';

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
  document.body.style.removeProperty('font-family');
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

/** Row headers in the order a user reads them, without the level said to a screen reader. */
async function rowHeaders() {
  const cells = await page.getByRole('rowheader').elements();
  return cells.map((cell: Element) =>
    [...cell.querySelectorAll('slot')].map((slot) => slot.textContent?.trim()).join(' '),
  );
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

  it('announces the rows again when data is replaced, so a slot shows the new record', async () => {
    await mount();
    const seen: string[] = [];
    el.addEventListener('rows-change', (event) =>
      seen.push(event.rows.map((row) => (row.original as Product).status).join(' ')),
    );

    // Same rows, one record changed: what an action in a cell does.
    el.data = PRODUCTS.map((p) => (p.sku === 'SKU-1042' ? { ...p, status: 'active' } : p));
    await settle();

    expect(seen).toEqual(['active active active']);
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

  it('sorts by one column at a time, Shift held or not', async () => {
    await mount();

    await userEvent.click(page.getByRole('button', { name: 'Name' }));
    await userEvent.keyboard('{Shift>}');
    await userEvent.click(page.getByRole('button', { name: 'In stock' }));
    await userEvent.keyboard('{/Shift}');
    await settle();

    // One sorted column, so one header carries aria-sort.
    expect(el.sorting).toEqual([{ id: 'stock', desc: false }]);
    expect(shadow().querySelectorAll('th[aria-sort]')).toHaveLength(1);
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

  it('sorts accented letters with their base letter', async () => {
    const data = ['Zoé', 'Éric', 'Bob'].map((name, i) => ({ ...PRODUCTS[i], name }));
    await mount({ data, sorting: [{ id: 'name', desc: false }] });

    expect(el.visibleRows.map((row) => row.original.name)).toEqual(['Bob', 'Éric', 'Zoé']);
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

  it('follows meta on columns named by a nested key or by their header', async () => {
    await mount({
      data: PRODUCTS.map((p) => ({ ...p, supplier: { name: 'Luxen Works' } })),
      columns: [
        ...COLUMNS,
        // TanStack names these `supplier_name`, `Doubled` and `Length`.
        { accessorKey: 'supplier.name', header: 'Supplier', meta: { hidden: true } },
        { accessorFn: (p) => p.stock * 2, header: 'Doubled', meta: { hidden: true } },
        { accessorFn: (p) => p.name.length, header: 'Length', meta: { pinned: 'start' } },
      ] as DataTableColumn<Product>[],
    });

    expect(await columnHeaders()).toEqual(['Length', 'SKU', 'Name', 'In stock', 'Status']);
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

  it('keeps the offset of a second pinned column right once the table has moved', async () => {
    await mount({ columnPinning: { start: ['sku', 'name'], end: [] } });
    const sku = shadow().querySelector<HTMLElement>('th[data-column-id="sku"]')!;
    const name = shadow().querySelector<HTMLElement>('th[data-column-id="name"]')!;
    const offset = () => parseFloat(getComputedStyle(name).insetInlineStart);
    // Moved in the page (a framework reordering), then resized.
    document.body.append(el);
    const before = sku.getBoundingClientRect().width;

    el.style.cssText = 'display: block; inline-size: 10rem';
    await waitUntil(() => Math.abs(offset() - sku.getBoundingClientRect().width) < 0.5);

    expect(sku.getBoundingClientRect().width).not.toBeCloseTo(before, 0);
    expect(offset()).toBeCloseTo(sku.getBoundingClientRect().width, 0);
  });
});

describe('The column manager lets a user choose columns', () => {
  async function openManager() {
    await userEvent.click(page.getByRole('button', { name: 'Columns' }));
    await settle();
  }

  it('keeps the focus ring of an edge checkbox inside the panel (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount({ withColumnManager: true });
    await openManager();

    await userEvent.tab();
    const box = deepActiveElement() as HTMLElement;
    expect(box.getAttribute('type')).toBe('checkbox');
    const style = getComputedStyle(box);
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    // The popover's panel, inside its 1px border.
    const popover = box.closest('.column-manager')!.parentElement!;
    const panel = popover.shadowRoot!.querySelector<HTMLElement>('[popover]')!;
    const inner = panel.getBoundingClientRect();
    const { left, top } = box.getBoundingClientRect();
    expect(left - ring).toBeGreaterThanOrEqual(inner.left + panel.clientLeft);
    expect(top - ring).toBeGreaterThanOrEqual(inner.top + panel.clientTop);
  });

  it('hides a column when its box is unchecked, and reports it', async () => {
    await mount({ withColumnManager: true });
    const changes: unknown[] = [];
    el.addEventListener('column-change', (event) => changes.push(event.columnVisibility));
    await openManager();

    await userEvent.click(page.getByRole('checkbox', { name: 'Name' }));
    await settle();

    expect(await columnHeaders()).toEqual(['SKU', 'In stock', 'Status']);
    expect(changes).toEqual([{ name: false }]);
  });

  it('moves a column with its move buttons, keeping focus on the button', async () => {
    await mount({ withColumnManager: true });
    await openManager();

    await userEvent.click(page.getByRole('button', { name: 'Move Status up' }));
    await settle();

    expect(await columnHeaders()).toEqual(['SKU', 'Name', 'Status', 'In stock']);
    expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Move Status up');
  });

  it('keeps focus on the move button of a column whose id holds a quote', async () => {
    await mount({
      withColumnManager: true,
      columns: [
        ...COLUMNS.slice(0, 3),
        { accessorKey: 'status', id: 'status"flag', header: 'Status' },
      ],
    });
    await openManager();

    await userEvent.click(page.getByRole('button', { name: 'Move Status up' }));
    await settle();

    expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Move Status up');
  });

  it('marks the first column’s move up button as unavailable', async () => {
    await mount({ withColumnManager: true });
    await openManager();

    const up = (await page.getByRole('button', { name: 'Move SKU up' }).element()) as HTMLElement;
    expect(up.getAttribute('aria-disabled')).toBe('true');
  });

  it('remembers the choice under persist-key across page loads', async () => {
    await mount({ withColumnManager: true, persistKey: 'products-columns' });
    await openManager();
    await userEvent.click(page.getByRole('checkbox', { name: 'Status' }));
    await settle();
    el.remove();

    await mount({ persistKey: 'products-columns' });

    expect(await columnHeaders()).toEqual(['SKU', 'Name', 'In stock']);
  });

  it('resets the columns to their definitions', async () => {
    await mount({ withColumnManager: true, columnVisibility: { name: false } });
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

  it('draws the expand button as a 24px square (WCAG 2.5.8)', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants' });

    const button = await page.getByRole('button', { name: 'Expand SKU-2087' }).element();
    const { width, height } = button.getBoundingClientRect();
    expect([width, height]).toEqual([24, 24]);
  });

  it('shows sub-rows under their parent when expanded', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants' });
    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-1042']);

    await userEvent.click(page.getByRole('button', { name: 'Expand SKU-2087' }));
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-2087-B', 'SKU-2087-G', 'SKU-1042']);
    const toggle = await page.getByRole('button', { name: 'Collapse SKU-2087' }).element();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('names the checkbox of each sub-row after its own row, under every parent', async () => {
    const lamp = { sku: 'SKU-1042-W', name: 'Desk lamp, white', stock: 40, status: 'active' };
    await mount({
      data: [NESTED[0], { ...PRODUCTS[1], variants: [lamp as Product] }],
      subRowsKey: 'variants',
      selection: 'multiple',
      expanded: true,
    });

    // The first sub-row of each parent: same place among its siblings.
    expect(
      await page.getByRole('checkbox', { name: 'Select SKU-2087-B level 2' }).query(),
    ).toBeTruthy();
    expect(
      await page.getByRole('checkbox', { name: 'Select SKU-1042-W level 2' }).query(),
    ).toBeTruthy();
  });

  /** Where the text of a row's header cell starts. */
  const textStart = (rowId: string) => {
    const th = shadow().querySelector(`tr[data-row-id="${rowId}"] > th`)!;
    const walker = document.createTreeWalker(th, NodeFilter.SHOW_TEXT, (node) =>
      node.textContent?.trim() === rowId ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
    );
    const range = document.createRange();
    range.selectNodeContents(walker.nextNode()!);
    return Math.round(range.getBoundingClientRect().left);
  };

  /** What a token resolves to on the page. */
  const token = (name: string) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  };

  it('steps a sub-row in from its parent, or lines it up at 0px', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', expanded: true });
    expect(textStart('SKU-2087-B') - textStart('SKU-2087')).toBe(16);

    el.style.setProperty('--sub-row-indent', '0px');
    expect(textStart('SKU-2087-B')).toBe(textStart('SKU-2087'));
  });

  it('says the level of a sub-row to a screen reader (WCAG 1.3.1 / RGAA 5.7)', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', expanded: true });

    const header = page.getByRole('rowheader', { name: 'SKU-2087-B level 2' });
    expect(await header.query()).toBeTruthy();
  });

  it('keeps rows expanded when an action replaces the data', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants' });
    await userEvent.click(page.getByRole('button', { name: 'Expand SKU-2087' }));
    await settle();

    el.data = NESTED.map((product) => ({ ...product, stock: 1 }));
    await settle();

    expect(await rowHeaders()).toContain('SKU-2087-B');
  });

  it('finds a sub-row, opens its parent, and folds it back after the search', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', withSearch: true });
    const search = page.getByRole('searchbox', { name: 'Search' });

    await userEvent.type(search, 'grey');
    await settle();
    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-2087-G']);

    await userEvent.clear(search);
    await settle();
    expect(await rowHeaders()).toEqual(['SKU-2087', 'SKU-1042']);
  });

  it('lets a user fold a parent opened by the search', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', globalFilter: 'grey' });

    await userEvent.click(page.getByRole('button', { name: /^Collapse/ }));
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-2087']);
  });

  it('indents sub-rows by their depth when --sub-row-indent is set', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', expanded: true });
    el.style.setProperty('--sub-row-indent', '2rem');

    expect(textStart('SKU-2087-B') - textStart('SKU-2087')).toBe(32);
  });

  it('sets sub-rows on a tinted ground, a level below their parent', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', expanded: true });
    const cell = (rowId: string) =>
      getComputedStyle(shadow().querySelector(`tr[data-row-id="${rowId}"] > td`)!).backgroundColor;

    expect(cell('SKU-2087-B')).toBe(token('--l-color-bg-fill-neutral-soft'));
    expect(cell('SKU-2087')).not.toBe(cell('SKU-2087-B'));

    el.style.setProperty('--sub-row-background-color', 'rgb(0, 0, 200)');
    expect(cell('SKU-2087-B')).toBe('rgb(0, 0, 200)');
  });

  it('names a sub-row part, for a stylesheet to reach', async () => {
    const sheet = document.createElement('style');
    sheet.textContent = 'l-data-table::part(row sub-row) { font-style: italic; }';
    document.head.append(sheet);
    try {
      await mount({ data: NESTED, subRowsKey: 'variants', expanded: true });
      const row = (rowId: string) =>
        getComputedStyle(shadow().querySelector(`tr[data-row-id="${rowId}"]`)!).fontStyle;

      expect(row('SKU-2087-B')).toBe('italic');
      expect(row('SKU-2087')).toBe('normal');
    } finally {
      sheet.remove();
    }
  });

  it('keeps the selection tint on a selected sub-row', async () => {
    await mount({
      data: NESTED,
      subRowsKey: 'variants',
      expanded: true,
      selection: 'multiple',
      rowSelection: { 'SKU-2087-B': true },
    });
    const cell = shadow().querySelector('tr[data-row-id="SKU-2087-B"] > td:not(.select-cell)')!;

    expect(getComputedStyle(cell).backgroundColor).toBe(token('--l-color-bg-state-selected'));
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

describe('The table takes a custom look from outside', () => {
  let sheet: HTMLStyleElement | undefined;
  afterEach(() => sheet?.remove());

  /** A consumer's stylesheet, in the page. */
  function addStyles(css: string) {
    sheet = document.createElement('style');
    sheet.textContent = css;
    document.head.append(sheet);
  }

  it('frames the scroller, so rows that scroll stay inside the rounded corners', async () => {
    await mount();
    const scroller = getComputedStyle(shadow().querySelector('.scroller')!);
    const table = getComputedStyle(shadow().querySelector('table')!);

    expect([scroller.borderTopWidth, scroller.borderTopStyle]).toEqual(['1px', 'solid']);
    expect(scroller.borderTopLeftRadius).not.toBe('0px');
    expect(table.borderTopWidth).toBe('0px');
  });

  it('reads the CSS custom properties set on the element', async () => {
    await mount();
    el.style.setProperty('--divider-color', 'rgb(200, 0, 0)');
    el.style.setProperty('--border-color', 'rgb(0, 150, 0)');
    el.style.setProperty('--header-background-color', 'rgb(0, 0, 200)');

    const cell = await page.getByRole('cell', { name: 'Desk lamp' }).element();
    expect(getComputedStyle(cell).borderTopColor).toBe('rgb(200, 0, 0)');
    expect(getComputedStyle(shadow().querySelector('.scroller')!).borderTopColor).toBe(
      'rgb(0, 150, 0)',
    );
    const header = await page.getByRole('columnheader', { name: 'Name' }).element();
    expect(getComputedStyle(header).backgroundColor).toBe('rgb(0, 0, 200)');
  });

  it('keeps its own look in a container that sets the same CSS custom properties', async () => {
    // As `.l-disclosure[data-variant='bordered']` does for itself.
    const box = document.createElement('div');
    box.style.cssText =
      '--border-color: rgb(200, 0, 0); --border-radius: 0px; --header-background-color: rgb(0, 0, 200)';
    document.body.append(box);
    try {
      await mount();
      box.append(el);
      await settle();

      const scroller = getComputedStyle(shadow().querySelector('.scroller')!);
      expect(scroller.borderTopColor).not.toBe('rgb(200, 0, 0)');
      expect(scroller.borderTopLeftRadius).not.toBe('0px');
      const header = await page.getByRole('columnheader', { name: 'Name' }).element();
      expect(getComputedStyle(header).backgroundColor).not.toBe('rgb(0, 0, 200)');
    } finally {
      box.remove();
    }
  });

  it('keeps its CSS custom properties away from the content of its cells', async () => {
    // A badge reads the same names, with its own defaults.
    await mount(
      {},
      `<span slot="cell:status:SKU-1042" class="probe" style="border: 1px solid var(--border-color, rgb(1, 2, 3)); border-radius: var(--border-radius, 3px); background-color: var(--background-color, rgb(4, 5, 6))">Active</span>
       <span slot="cell:status:SKU-2087" class="own" style="--border-color: rgb(7, 8, 9); border: 1px solid var(--border-color)">Active</span>`,
    );
    el.style.cssText =
      '--border-color: rgb(200, 0, 0); --border-radius: 0px; --background-color: rgb(0, 0, 200)';
    const probe = getComputedStyle(el.querySelector('.probe')!);

    expect(probe.borderTopColor).toBe('rgb(1, 2, 3)');
    expect(probe.borderTopLeftRadius).toBe('3px');
    expect(probe.backgroundColor).toBe('rgb(4, 5, 6)');
    // A value set on the content itself still applies.
    expect(getComputedStyle(el.querySelector('.own')!).borderTopColor).toBe('rgb(7, 8, 9)');
  });

  it('tints the row under the pointer', async () => {
    await mount();
    const cell = await page.getByRole('cell', { name: 'Office chair' }).element();

    await userEvent.hover(cell);

    expect(getComputedStyle(cell).backgroundImage).toContain('gradient');
  });

  it('leaves a detail row untinted under the pointer', async () => {
    await mount(
      { rowDetail: true, expanded: { 'SKU-1042': true } },
      '<p slot="row-detail:SKU-1042">Reorder from the supplier</p>',
    );
    const detail = shadow().querySelector('.detail-row > td')!;

    await userEvent.hover(el.querySelector('p')!);

    expect(getComputedStyle(detail).backgroundImage).toBe('none');
  });

  it('stripes every other record, an open detail row left out of the count', async () => {
    await mount(
      { rowDetail: true, expanded: { 'SKU-2087': true } },
      '<p slot="row-detail:SKU-2087">Reorder from the supplier</p>',
    );
    el.style.setProperty('--row-stripe-color', 'rgb(0, 150, 0)');
    const image = async (name: string) =>
      getComputedStyle(await page.getByRole('cell', { name }).element()).backgroundImage;

    expect(await image('Office chair')).toBe('none');
    expect(await image('Desk lamp')).toContain('rgb(0, 150, 0)');
    expect(await image('Bookshelf')).toBe('none');
  });

  it('keeps a pinned cell opaque under its stripe', async () => {
    await mount({ columnPinning: { start: ['sku'], end: [] } });
    el.style.setProperty('--row-stripe-color', 'rgb(0, 150, 0)');
    const cell = await page.getByRole('rowheader', { name: 'SKU-1042' }).element();

    expect(getComputedStyle(cell).backgroundImage).toContain('rgb(0, 150, 0)');
    expect(getComputedStyle(cell).backgroundColor).toBe(
      getComputedStyle(shadow().querySelector('table')!).backgroundColor,
    );
  });

  it('lets a stylesheet reach header cells, sort buttons, rows and cells through parts', async () => {
    addStyles(`
      l-data-table::part(header-cell) { text-transform: uppercase; }
      l-data-table::part(sort-button sorted) { color: rgb(0, 150, 0); }
      l-data-table::part(row selected) { background-color: rgb(0, 0, 200); }
      l-data-table::part(cell) { font-style: italic; }
    `);
    await mount({ selection: 'multiple', sorting: [{ id: 'name', desc: false }] });
    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-1042' }));
    await settle();

    const header = await page.getByRole('columnheader', { name: 'Status' }).element();
    expect(getComputedStyle(header).textTransform).toBe('uppercase');
    const sorted = await page.getByRole('button', { name: 'Name' }).element();
    expect(getComputedStyle(sorted).color).toBe('rgb(0, 150, 0)');
    // The title inside the sort button follows its header cell.
    expect(getComputedStyle(sorted).textTransform).toBe('uppercase');
    const row = (await page.getByRole('rowheader', { name: 'SKU-1042' }).element()).parentElement!;
    expect(getComputedStyle(row).backgroundColor).toBe('rgb(0, 0, 200)');
    const cell = await page.getByRole('cell', { name: 'Desk lamp' }).element();
    expect(getComputedStyle(cell).fontStyle).toBe('italic');
  });

  it('styles a row from its data, its pinned and selection cells included', async () => {
    addStyles(`
      l-data-table::part(row archived) { font-style: italic; }
      l-data-table::part(cell archived) { background-color: rgb(0, 150, 0); }
    `);
    await mount({
      selection: 'multiple',
      columnPinning: { start: ['sku'], end: [] },
      rowPart: (row) => (row.original.status === 'archived' ? 'archived' : undefined),
    });
    const tinted = () =>
      [...shadow().querySelectorAll('tbody > tr')]
        .filter((tr) =>
          [...tr.children].every(
            (cell) => getComputedStyle(cell).backgroundColor === 'rgb(0, 150, 0)',
          ),
        )
        .map((tr) => tr.getAttribute('data-row-id'));

    expect(tinted()).toEqual(['SKU-1042']);
    const row = (await page.getByRole('rowheader', { name: 'SKU-1042' }).element()).parentElement!;
    expect(getComputedStyle(row).fontStyle).toBe('italic');

    // The page's own rule follows new records.
    el.data = PRODUCTS.map((product) => ({ ...product, status: 'active' }));
    await settle();
    expect(tinted()).toEqual([]);
  });

  it('shows that a named row is selected or current, and hovered, on every cell', async () => {
    addStyles(`l-data-table::part(cell late) { background-color: rgb(0, 150, 0); }`);
    await mount({
      selection: 'multiple',
      columnPinning: { start: ['sku'], end: [] },
      rowPart: () => 'late',
      rowSelection: { 'SKU-2087': true },
      currentRow: 'SKU-1042',
    });
    el.style.setProperty('--l-color-bg-state-selected', 'rgb(0, 0, 200)');
    el.style.setProperty('--row-background-color-hover', 'rgb(200, 0, 0)');
    const images = (id: string) =>
      [...shadow().querySelectorAll(`tr[data-row-id="${id}"] > *`)].map(
        (cell) => getComputedStyle(cell).backgroundImage,
      );

    for (const id of ['SKU-2087', 'SKU-1042']) {
      for (const image of images(id)) expect(image).toContain('rgb(0, 0, 200)');
    }
    for (const image of images('SKU-3310')) expect(image).toBe('none');

    // The hover tint adds to the state, it does not replace it.
    await userEvent.hover(page.getByRole('cell', { name: 'Office chair' }));
    for (const image of images('SKU-2087')) {
      expect(image).toMatch(/rgb\(200, 0, 0\).*rgb\(0, 0, 200\)/);
    }
  });

  it('keeps the state names of a row that takes a name of its own', async () => {
    addStyles(`l-data-table::part(row selected late) { background-color: rgb(0, 0, 200); }`);
    await mount({ selection: 'multiple', rowPart: () => 'late urgent' });
    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-1042' }));
    await settle();

    const row = (await page.getByRole('rowheader', { name: 'SKU-1042' }).element()).parentElement!;
    expect(getComputedStyle(row).backgroundColor).toBe('rgb(0, 0, 200)');
  });
});

describe('A totals row sums the rows', () => {
  /** Stock summed over the rows the filters keep, on every page. */
  const TOTALS: DataTableColumn<Product>[] = COLUMNS.map((def) =>
    'accessorKey' in def && def.accessorKey === 'sku'
      ? { ...def, footer: 'Total' }
      : 'accessorKey' in def && def.accessorKey === 'stock'
        ? {
            ...def,
            footer: ({ table }) =>
              String(
                table.getFilteredRowModel().rows.reduce((sum, row) => sum + row.original.stock, 0),
              ),
          }
        : def,
  );
  const totals = () => shadow().querySelector('tfoot');

  it('adds a totals row from the footers of the columns', async () => {
    await mount({ columns: TOTALS });

    const row = totals()!.querySelector('tr')!;
    expect(row.querySelector('th[scope="row"]')?.textContent?.trim()).toBe('Total');
    expect([...row.querySelectorAll('td')].map((td) => td.textContent?.trim())).toEqual([
      '',
      '16301',
      '',
    ]);
  });

  it('sums only the rows a filter keeps', async () => {
    await mount({ columns: TOTALS, globalFilter: 'Desk' });

    expect(totals()!.textContent).toContain('4210');
  });

  it('takes rich content from a footer slot', async () => {
    await mount({ columns: TOTALS }, '<strong slot="footer:stock">16,301 units</strong>');

    expect(page.getByText('16,301 units').query()).not.toBeNull();
    expect(el.querySelector('strong')!.assignedSlot!.closest('td')).not.toBeNull();
  });

  it('adds no totals row when no column has a footer', async () => {
    await mount();

    expect(totals()).toBeNull();
  });

  it('counts the totals row as the last row of a paged table', async () => {
    await mount({
      data: MANY,
      pageSize: 10,
      columns: [{ accessorKey: 'sku', header: 'SKU', footer: 'Total', meta: { rowHeader: true } }],
    });

    expect(shadow().querySelector('table')!.getAttribute('aria-rowcount')).toBe('32');
    expect(totals()!.querySelector('tr')!.getAttribute('aria-rowindex')).toBe('32');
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

  it('paints the placeholders in the skeleton’s loading color', async () => {
    await mount({ data: [], loading: true });
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--l-color-bg-loading)';
    document.body.append(probe);

    const bar = shadow().querySelector('.placeholder')!;
    expect(getComputedStyle(bar).backgroundColor).toBe(getComputedStyle(probe).backgroundColor);
    probe.remove();
  });

  it('marks the table busy and draws placeholder rows while loading', async () => {
    await mount({ data: [], loading: true });

    const table = (await page.getByRole('table').element()) as HTMLElement;
    expect(table.getAttribute('aria-busy')).toBe('true');
    expect(shadow().querySelectorAll('tr.placeholder-row').length).toBeGreaterThan(0);
    expect(await page.getByRole('cell', { name: 'No data' }).query()).toBeNull();
  });

  it('dims the rows on screen while loading, but not the content of the loading slot', async () => {
    const opacity = () => getComputedStyle(shadow().querySelector('tbody > tr')!).opacity;

    await mount({ loading: true });
    expect(opacity()).toBe('0.6');

    await mount({ data: [], loading: true }, '<span slot="loading">Fetching products</span>');
    expect(opacity()).toBe('1');
  });

  it.each([
    ['loading', { loading: true }],
    ['empty', {}],
  ])(
    'tints a record under the pointer, but not the %s message',
    async (slot: string, init: Init) => {
      const tint = (cell: Element) => getComputedStyle(cell).backgroundImage;

      await mount();
      const record = shadow().querySelector('tbody td')!;
      await userEvent.hover(record);
      expect(tint(record)).not.toBe('none');

      await mount({ data: [], ...init }, `<span slot="${slot}">No products to show</span>`);
      const message = shadow().querySelector('tbody td')!;
      await userEvent.hover(message);
      expect(message.matches(':hover')).toBe(true);
      expect(tint(message)).toBe('none');
    },
  );
});

describe('A table with a height fits in it', () => {
  const box = (selector: string) => shadow().querySelector(selector)!.getBoundingClientRect();
  const TOOLBAR = '<div slot="toolbar">Toolbar</div>';

  it('leaves room for the toolbar and the pager, and scrolls its rows under the header', async () => {
    await mount({ data: MANY, pageSize: 20 }, TOOLBAR);
    el.style.height = '300px';
    await settle();

    const host = el.getBoundingClientRect();
    expect(box('.toolbar').top).toBeCloseTo(host.top, 0);
    expect(box('.scroller').top).toBeCloseTo(box('.toolbar').bottom, 0);
    expect(box('.footer').top).toBeCloseTo(box('.scroller').bottom, 0);
    expect(box('.footer').bottom).toBeCloseTo(host.bottom, 0);

    const scroller = shadow().querySelector('.scroller')!;
    const header = box('thead th').top;
    scroller.scrollTop = 200;
    expect(scroller.scrollTop).toBe(200);
    expect(box('thead th').top).toBeCloseTo(header, 0);
  });

  it('still scrolls when the page gives the element another display', async () => {
    await mount({ data: MANY });
    el.style.height = '300px';
    const scroller = shadow().querySelector('.scroller')!;

    for (const display of ['block', 'grid', 'inline-block']) {
      el.style.display = display;
      expect([display, Math.round(box('.scroller').height)]).toEqual([display, 300]);
      expect(scroller.scrollHeight).toBeGreaterThan(300);
    }
  });

  it('keeps the frame of a short table around its rows', async () => {
    await mount({}, TOOLBAR);
    const natural = box('.scroller').height;
    el.style.height = '600px';
    await settle();

    expect(box('.scroller').height).toBeCloseTo(natural, 0);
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

  it('opens on the page set before it renders', async () => {
    await mount({ data: MANY, pageSize: 10, pagination: { pageIndex: 2, pageSize: 10 } });

    expect((await rowHeaders())[0]).toBe('SKU-021');
  });

  it('goes back to the first page when page-size changes', async () => {
    await mount({ data: MANY, pageSize: 10 });
    el.table.nextPage();
    await settle();

    el.pageSize = 5;
    await settle();

    expect((await rowHeaders())[0]).toBe('SKU-001');
    expect(el.pagination).toEqual({ pageIndex: 0, pageSize: 5 });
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
    await mount({ data: MANY, pageSize: 20, pager: 'show-more' });
    expect((await rowHeaders()).length).toBe(20);

    await userEvent.click(page.getByRole('button', { name: 'Show more' }));
    await settle();

    expect((await rowHeaders()).length).toBe(30);
    expect(await page.getByRole('button', { name: 'Show more' }).query()).toBeNull();
    // The button is gone: focus stays in the table rather than falling to the page.
    expect(deepActiveElement()?.tagName).toBe('TABLE');
  });
});

describe('A paged table keeps the reader’s place', () => {
  const next = () => userEvent.click(page.getByRole('button', { name: 'Next' }));

  it('stays on the page when an action replaces the data', async () => {
    await mount({ data: MANY, pageSize: 10 });
    await next();

    el.data = MANY.map((product) => ({ ...product, stock: 1 }));
    await settle();

    expect(await page.getByText('Page 2 of 3').query()).toBeTruthy();
  });

  it('keeps the page set before the data arrives', async () => {
    await mount({ data: [], pageSize: 10, pagination: { pageIndex: 2, pageSize: 10 } });

    el.data = MANY;
    await settle();

    expect((await rowHeaders())[0]).toBe('SKU-021');
  });

  it('goes back to the first page on a new sort or search, and reports it', async () => {
    await mount({ data: MANY, pageSize: 10, withSearch: true });
    const pages: number[] = [];
    el.addEventListener('page-change', (event) => pages.push(event.pagination.pageIndex));

    await next();
    await userEvent.click(page.getByRole('button', { name: 'Name' }));
    await settle();
    await next();
    await userEvent.type(page.getByRole('searchbox', { name: 'Search' }), 'Product');
    await settle();

    expect(pages).toEqual([1, 0, 1, 0]);
  });

  it('turns to the last page when the current one is gone', async () => {
    await mount({ data: MANY, pageSize: 10, pagination: { pageIndex: 2, pageSize: 10 } });
    const pages: number[] = [];
    el.addEventListener('page-change', (event) => pages.push(event.pagination.pageIndex));

    el.data = MANY.slice(0, 15);
    await settle();

    expect(await page.getByText('Page 2 of 2').query()).toBeTruthy();
    expect((await rowHeaders())[0]).toBe('SKU-011');
    expect(pages).toEqual([1]);
  });

  it('shows the top of the next page', async () => {
    await mount({ data: MANY, pageSize: 15 });
    el.style.setProperty('--max-height', '12rem');
    const scroller = shadow().querySelector('.scroller')!;
    scroller.scrollTop = 400;

    await next();
    await settle();

    expect(scroller.scrollTop).toBe(0);
  });

  it('counts open detail rows in the row positions', async () => {
    await mount({
      data: MANY,
      pageSize: 10,
      rowDetail: true,
      expanded: { 'SKU-001': true, 'SKU-011': true },
    });
    await next();
    await settle();

    // 1 header row, 30 records, 2 details.
    expect(shadow().querySelector('table')!.getAttribute('aria-rowcount')).toBe('33');
    const indexes = [...shadow().querySelectorAll('tbody > tr')].map((tr) =>
      Number(tr.getAttribute('aria-rowindex')),
    );
    // 1 header + 10 records + 1 detail come before.
    expect(indexes.slice(0, 3)).toEqual([13, 14, 15]);
  });
});

describe('Rows without a row-key', () => {
  it('closes an open row rather than opening the record that takes its place', async () => {
    await mount({ data: MANY, rowKey: '', rowDetail: true });
    await userEvent.click(page.getByRole('button', { name: /^Expand/ }).first());
    await settle();
    expect(shadow().querySelectorAll('.detail-row').length).toBe(1);
    const states: unknown[] = [];
    el.addEventListener('expand-change', (event) => states.push(event.expanded));

    el.data = MANY.slice(1);
    await settle();

    expect(shadow().querySelectorAll('.detail-row').length).toBe(0);
    expect(states).toEqual([{}]);
  });

  it('keeps rows opened before the data arrives', async () => {
    await mount({ data: [], rowKey: '', rowDetail: true, expanded: { 0: true } });

    el.data = MANY;
    await settle();

    expect(shadow().querySelectorAll('.detail-row').length).toBe(1);
  });
});

describe('Columns group under a shared header', () => {
  const GROUPED: DataTableColumn<Product>[] = [
    { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
    {
      header: 'Details',
      columns: [
        { accessorKey: 'name', header: 'Name' },
        { accessorKey: 'stock', header: 'In stock' },
      ],
    },
  ];

  it('gives each column one header, and the group its scope (WCAG 1.3.1 / RGAA 5.7)', async () => {
    await mount({ columns: GROUPED, sorting: [{ id: 'sku', desc: false }] });

    const headers = [...shadow().querySelectorAll('thead th')].map((th) => th.textContent.trim());
    expect(headers).toEqual(['SKU', 'Details', 'Name', 'In stock']);
    expect(shadow().querySelectorAll('[aria-sort]').length).toBe(1);
    expect(shadow().querySelector('th[data-column-id="Details"]')!.getAttribute('scope')).toBe(
      'colgroup',
    );
  });

  it('puts slotted content inside the sort button', async () => {
    await mount({ columns: GROUPED }, '<span slot="header:sku">Reference</span>');

    expect(await page.getByRole('button', { name: 'Reference' }).query()).toBeTruthy();
  });

  it('scrolls a group pinned in part, so it never covers the next one', async () => {
    await mount({
      columns: [
        {
          header: 'Product',
          columns: [
            { accessorKey: 'sku', header: 'SKU', meta: { pinned: 'start', width: '8rem' } },
            { accessorKey: 'name', header: 'Name', meta: { width: '30rem' } },
          ],
        },
        {
          header: 'Stock',
          columns: [{ accessorKey: 'stock', header: 'In stock', meta: { width: '30rem' } }],
        },
      ],
    });
    shadow().querySelector('.scroller')!.scrollLeft = 9999;
    await settle();

    const box = (id: string) =>
      shadow().querySelector(`th[data-column-id="${id}"]`)!.getBoundingClientRect();
    expect(Math.round(box('Product').right)).toBeLessThanOrEqual(Math.round(box('Stock').left));
  });

  it('keeps both header rows in view, one under the other', async () => {
    await mount({ columns: GROUPED, data: MANY });
    el.style.setProperty('--max-height', '12rem');
    const scroller = shadow().querySelector('.scroller')!;
    scroller.scrollTop = 200;
    await settle();

    const box = (id: string) =>
      shadow().querySelector(`th[data-column-id="${id}"]`)!.getBoundingClientRect();
    expect(Math.round(box('name').top)).toBe(Math.round(box('Details').bottom));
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
    await mount({ data: MANY, pageSize: 10, pager: 'show-more' });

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
    await mount({ selection: 'multiple' });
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
    await mount({ selection: 'multiple' });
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
    expect(all.indeterminate).toBe(false);
  });

  it('shows select all as checked once every selectable row is', async () => {
    await mount({ selection: 'multiple', selectableRows: (row) => row.original.stock > 100 });

    await userEvent.click(page.getByRole('checkbox', { name: 'Select all rows' }));
    await settle();

    const all = page.getByRole('checkbox', { name: 'Select all rows', checked: true });
    expect(await all.query()).toBeTruthy();
  });

  it('selects only the rows that match a search, not the parent shown around them', async () => {
    const data = [
      { ...PRODUCTS[0], variants: [{ ...PRODUCTS[1], sku: 'SKU-G', name: 'Grey one' }] },
      PRODUCTS[2],
    ];
    await mount({ data, subRowsKey: 'variants', selection: 'multiple', globalFilter: 'grey' });
    const all = page.getByRole('checkbox', { name: 'Select all rows' });

    await userEvent.click(all);
    await settle();
    expect(el.rowSelection).toEqual({ 'SKU-G': true });
    const box = (await all.element()) as HTMLInputElement;
    expect([box.checked, box.indeterminate]).toEqual([true, false]);

    await userEvent.click(all);
    await settle();
    expect(el.rowSelection).toEqual({});
  });

  it('selects a range with Shift', async () => {
    await mount({ selection: 'multiple' });

    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-2087' }));
    await userEvent.keyboard('{Shift>}');
    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-3310' }));
    await userEvent.keyboard('{/Shift}');
    await settle();

    expect(el.rowSelection).toEqual({ 'SKU-1042': true, 'SKU-2087': true, 'SKU-3310': true });
  });

  it('forgets a Shift + Space that ended away from the checkbox', async () => {
    await mount({ selection: 'multiple' });
    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-2087' }));

    // Shift + Space pressed on a checkbox, then the pointer goes elsewhere before release.
    await userEvent.keyboard('{Shift>}[Space>]');
    await userEvent.click(page.getByRole('cell', { name: 'Desk lamp' }));
    await userEvent.keyboard('[/Space]{/Shift}');
    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-3310' }));
    await settle();

    expect(el.rowSelection).toEqual({ 'SKU-2087': true, 'SKU-3310': true });
  });

  it('names the checkbox of a row whose id holds a space', async () => {
    await mount({ rowKey: 'name', selection: 'multiple' });

    expect(await page.getByRole('checkbox', { name: 'Select SKU-1042' }).query()).toBeTruthy();
  });

  it('keeps one row selected in single mode', async () => {
    await mount({ selection: 'single' });

    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-2087' }));
    await userEvent.click(page.getByRole('checkbox', { name: 'Select SKU-1042' }));
    await settle();

    expect(el.rowSelection).toEqual({ 'SKU-1042': true });
    expect(await page.getByRole('checkbox', { name: 'Select all rows' }).query()).toBeNull();
  });

  it('disables the checkbox of a row that cannot be selected', async () => {
    await mount({
      selection: 'multiple',
      selectableRows: (row) => row.original.status === 'active',
    });

    const box = (await page
      .getByRole('checkbox', { name: 'Select SKU-1042' })
      .element()) as HTMLInputElement;
    expect(box.disabled).toBe(true);
  });

  it('announces how many rows are selected', async () => {
    await mount({ selection: 'multiple' });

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

  it('ignores accents, and leaves hidden columns out', async () => {
    const data = [{ ...PRODUCTS[0], name: 'Étagère' }, PRODUCTS[1]];
    await mount({ data, globalFilter: 'etagere' });
    expect(await rowHeaders()).toEqual(['SKU-2087']);

    el.globalFilter = 'archived';
    await settle();
    expect(await rowHeaders()).toEqual(['SKU-1042']);

    el.columnVisibility = { status: false };
    await settle();
    expect(await rowHeaders()).toEqual([]);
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

  it('hints how a text filter matches its values', async () => {
    await mount({ columns: FILTERED });
    await openFilter('Name');

    const field = await page.getByRole('searchbox', { name: 'Filter Name' }).element();
    expect(field.getAttribute('placeholder')).toBe('Contains…');
  });

  it('filters a column by values picked in a menu, with counts', async () => {
    await mount({ columns: FILTERED });
    await openFilter('Status');

    const archived = page.getByRole('menuitemcheckbox', { name: /archived/ });
    // The role is on the item's inner box; the value and its count are the item's children.
    const item = ((await archived.element()).getRootNode() as ShadowRoot).host;
    expect(item.textContent).toMatch(/archived\s+1/);
    await userEvent.click(archived);
    await settle();

    expect(await rowHeaders()).toEqual(['SKU-1042']);
    expect(el.columnFilters).toEqual([{ id: 'status', value: ['archived'] }]);
    expect((await archived.element()).getAttribute('aria-checked')).toBe('true');
  });

  it('keeps the menu open while values are picked, to pick several', async () => {
    await mount({ columns: FILTERED });
    await openFilter('Status');

    await userEvent.click(page.getByRole('menuitemcheckbox', { name: /archived/ }));
    await settle();
    await userEvent.click(page.getByRole('menuitemcheckbox', { name: /active/ }));
    await settle();

    expect(el.columnFilters).toEqual([{ id: 'status', value: ['archived', 'active'] }]);
    expect(await page.getByRole('menu', { name: /Filter Status/ }).query()).toBeTruthy();
  });

  it('lines each filter button up with the title beside it', async () => {
    await mount({ columns: FILTERED });
    const middle = (node: Element) => {
      const box = node.getBoundingClientRect();
      return box.top + box.height / 2;
    };

    for (const name of ['Name', 'In stock', 'Status']) {
      const title = page.getByRole('button', { name, exact: true }).element();
      const filter = page.getByRole('button', { name: `Filter ${name}` }).element();
      expect(Math.abs(middle(title) - middle(filter)), name).toBeLessThan(0.5);
    }
  });

  it('shows a box beside each value, empty until it is picked', async () => {
    await mount({ columns: FILTERED, columnFilters: [{ id: 'status', value: ['archived'] }] });
    await openFilter('Status (active)');
    const box = async (name: RegExp, pseudo?: string) => {
      const inner = await page.getByRole('menuitemcheckbox', { name }).element();
      return getComputedStyle(
        (inner.getRootNode() as ShadowRoot).querySelector('[part~="check"]')!,
        pseudo,
      );
    };

    const empty = await box(/active/);
    expect(empty.visibility).toBe('visible');
    expect(empty.borderTopStyle).toBe('solid');
    expect((await box(/active/, '::before')).content).toBe('none');
    expect((await box(/archived/, '::before')).content).not.toBe('none');
  });

  it('lowers each box from the middle of the line toward its letters', async () => {
    // A sans-serif, as on most pages. How far the letters sit below the middle
    // of the line depends on the font, so the bounds below come from its metrics.
    document.body.style.fontFamily = 'ui-sans-serif, system-ui, sans-serif';
    await mount({ columns: FILTERED });
    await openFilter('Status');
    const inner = await page.getByRole('menuitemcheckbox', { name: /archived/ }).element();
    const item = (inner.getRootNode() as ShadowRoot).host as HTMLElement;
    const check = item.shadowRoot!.querySelector('[part~="check"]')!.getBoundingClientRect();

    // Where the label's letters sit: its baseline, from the font's metrics.
    const font = getComputedStyle(item);
    const context = document.createElement('canvas').getContext('2d')!;
    context.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    const metrics = context.measureText('x');
    const range = document.createRange();
    range.selectNodeContents(item);
    const line = range.getClientRects()[0];
    const ascent = metrics.fontBoundingBoxAscent;
    const baseline =
      line.top + (line.height - ascent - metrics.fontBoundingBoxDescent) / 2 + ascent;
    const lowercase = baseline - metrics.actualBoundingBoxAscent / 2;

    const middle = check.top + check.height / 2;
    // Below the middle of the line, where a centered box sits…
    expect(middle).toBeGreaterThan(line.top + line.height / 2 + 0.25);
    // …and no lower than the middle of the lowercase letters, give or take half a pixel.
    expect(middle).toBeLessThan(lowercase + 0.5);
  });

  it('clears a picked filter from its menu', async () => {
    await mount({ columns: FILTERED, columnFilters: [{ id: 'status', value: ['archived'] }] });
    await openFilter('Status (active)');

    await userEvent.click(page.getByRole('menuitem', { name: 'Clear' }));
    await settle();

    expect((await rowHeaders()).length).toBe(3);
  });

  it('offers Clear only while the column filters', async () => {
    await mount({ columns: FILTERED });
    await openFilter('Status');

    expect(await page.getByRole('menuitem', { name: 'Clear' }).query()).toBeNull();
  });

  it('keeps a style set on the header out of the menu', async () => {
    const sheet = document.createElement('style');
    sheet.textContent = 'l-data-table::part(header-cell) { text-transform: uppercase; }';
    document.head.append(sheet);
    try {
      await mount({ columns: FILTERED });
      await openFilter('Status');

      const item = await page.getByRole('menuitemcheckbox', { name: /archived/ }).element();
      expect(getComputedStyle(item).textTransform).toBe('none');
    } finally {
      sheet.remove();
    }
  });

  it('picks a value with the keyboard, the menu staying open (WCAG 2.1.1 / RGAA 7.3)', async () => {
    await mount({ columns: FILTERED });
    const menu = shadow().querySelector('.filter-menu')!;
    // Opened and closed once, so the filter button holds focus.
    await openFilter('Status');
    const hidden = waitForEvent(menu, 'after-hide');
    await userEvent.keyboard('{Escape}');
    await hidden;

    const shown = waitForEvent(menu, 'after-show');
    await userEvent.keyboard('{ArrowDown}');
    await shown;
    // The menu moves focus to its first value on the next frame.
    await waitUntil(() => deepActiveElement()?.getAttribute('role') === 'menuitemcheckbox');
    await userEvent.keyboard(' ');
    await settle();

    expect(el.columnFilters).toEqual([{ id: 'status', value: ['active'] }]);
    expect(await page.getByRole('menu', { name: /Filter Status/ }).query()).toBeTruthy();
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

  it('is left out with pager="none"', async () => {
    await mount({ data: MANY, pageSize: 10, pager: 'none' });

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

  it('loads the rows when the table moves in the page while waiting for them', async () => {
    const { dataSource } = server();
    await mount({ data: [], dataSource, pageSize: 10 });
    await waitUntil(() => el.loading);

    // A framework reordering: the element leaves the page and comes back.
    document.body.append(el);
    await waitUntil(() => el.visibleRows.length > 0);
    await settle();

    expect((await rowHeaders()).length).toBe(10);
  });

  it('announces the rows again when a reload brings new records under the same ids', async () => {
    let restocked = 0;
    await mount({
      data: [],
      dataSource: async () => ({
        rows: PRODUCTS.map((p) => ({ ...p, stock: p.stock + restocked })),
        total: PRODUCTS.length,
      }),
    });
    await waitUntil(() => el.visibleRows.length > 0 && !el.loading);
    await settle();
    const seen: number[] = [];
    el.addEventListener('rows-change', (event) =>
      seen.push((event.rows[0].original as Product).stock),
    );

    restocked = 1;
    await el.reload();
    await settle();

    expect(seen).toEqual([12005]);
  });

  it('waits for a pause in typing from any page', async () => {
    const { requests, dataSource } = server();
    await mount({ data: [], dataSource, pageSize: 10, withSearch: true });
    await waitUntil(() => el.visibleRows.length > 0);
    await userEvent.click(page.getByRole('button', { name: 'Next' }));
    await waitUntil(() => requests.length === 2 && !el.loading);

    await userEvent.click(page.getByRole('searchbox', { name: 'Search' }));
    for (const key of 'Pro') {
      await userEvent.keyboard(key);
      await new Promise((r) => setTimeout(r, 60));
    }
    await waitUntil(() => requests.length > 2 && !el.loading, 3000);
    await settle();

    expect(requests.slice(2).map((r) => [r.globalFilter, r.pagination.pageIndex])).toEqual([
      ['Pro', 0],
    ]);
  });

  it('loads the last page when the current one is gone', async () => {
    let total = 21;
    await mount({
      data: [],
      pageSize: 10,
      pagination: { pageIndex: 2, pageSize: 10 },
      dataSource: async ({ pagination: { pageIndex } }) => ({
        rows: MANY.slice(0, total).slice(pageIndex * 10, pageIndex * 10 + 10),
        total,
      }),
    });
    await waitUntil(() => el.visibleRows.length === 1);

    total = 20;
    await el.reload();
    await settle();

    expect((await rowHeaders())[0]).toBe('SKU-011');
    expect(await page.getByText('Page 2 of 2').query()).toBeTruthy();
    expect(el.loading).toBe(false);
  });

  it('says a request failed and loads again, keeping focus in the table', async () => {
    let online = false;
    await mount({
      data: [],
      dataSource: async () => {
        if (!online) throw new Error('offline');
        return { rows: PRODUCTS, total: PRODUCTS.length };
      },
    });
    await waitUntil(() => !el.loading);
    await settle();
    expect(await page.getByText('No data').query()).toBeNull();
    const region = () => shadow().querySelector('[aria-live="polite"][aria-atomic]')!;
    await waitUntil(() => region().textContent.includes('Couldn’t load the data'));
    expect(region().textContent.trim()).toBe('Couldn’t load the data');

    online = true;
    await userEvent.click(page.getByRole('button', { name: 'Try again' }));
    await waitUntil(() => el.visibleRows.length > 0 && !el.loading);
    await settle();

    expect((await rowHeaders()).length).toBe(3);
    expect(deepActiveElement()?.tagName).toBe('TABLE');
  });

  it('keeps focus in the table after a retry from the error slot', async () => {
    let online = false;
    await mount(
      {
        data: [],
        dataSource: async () => {
          if (!online) throw new Error('offline');
          return { rows: PRODUCTS, total: PRODUCTS.length };
        },
      },
      '<div slot="error"><button>Reload</button></div>',
    );
    await waitUntil(() => !el.loading);
    await settle();
    const button = el.querySelector('button')!;
    button.addEventListener('click', () => void el.reload());

    online = true;
    await userEvent.click(button);
    await waitUntil(() => el.visibleRows.length > 0 && !el.loading);
    await settle();

    expect(deepActiveElement()?.tagName).toBe('TABLE');
  });

  it('dims the content of the error slot while it loads again', async () => {
    let respond = () => {};
    let calls = 0;
    await mount(
      {
        data: [],
        dataSource: async () => {
          calls += 1;
          if (calls === 1) throw new Error('offline');
          await new Promise<void>((resolve) => (respond = resolve));
          return { rows: PRODUCTS, total: PRODUCTS.length };
        },
      },
      '<div slot="error"><button>Reload</button></div>',
    );
    await waitUntil(() => calls === 1 && !el.loading);
    await settle();
    const opacity = () => getComputedStyle(shadow().querySelector('tbody > tr')!).opacity;
    expect(opacity()).toBe('1');

    const button = el.querySelector('button')!;
    button.addEventListener('click', () => void el.reload());
    await userEvent.click(button);
    await settle();
    expect(el.loading).toBe(true);
    expect(opacity()).toBe('0.6');

    respond();
    await waitUntil(() => el.visibleRows.length > 0 && !el.loading);
    await settle();
    expect(opacity()).toBe('1');
  });

  it('asks once when the response has no total', async () => {
    let calls = 0;
    await mount({
      data: [],
      pageSize: 10,
      // Stops by itself, so a loop fails the test instead of hanging it.
      dataSource: async () => {
        calls += 1;
        return (calls > 20 ? { rows: [], total: 0 } : { rows: PRODUCTS }) as never;
      },
    });
    await waitUntil(() => calls > 0 && !el.loading);
    await settle();

    expect(calls).toBe(1);
    expect(el.pagination.pageIndex).toBe(0);
  });

  it('stays on the page when the page passes the same sort and filters again', async () => {
    const { dataSource } = server();
    const query = () => ({
      sorting: [{ id: 'name', desc: false }],
      columnFilters: [{ id: 'stock', value: [0, undefined] }],
    });
    await mount({ data: [], dataSource, pageSize: 10, ...query() });
    await waitUntil(() => el.visibleRows.length > 0 && !el.loading);
    await userEvent.click(page.getByRole('button', { name: 'Next' }));
    await settle();

    Object.assign(el, query());
    await settle();
    expect(el.pagination.pageIndex).toBe(1);

    el.sorting = [{ id: 'name', desc: true }];
    await settle();
    expect(el.pagination.pageIndex).toBe(0);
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

  describe('Announcements', () => {
    const polite = () =>
      shadow().querySelector('.l-visually-hidden[aria-live="polite"]')!.textContent.trim();

    it('says how many results a search leaves (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount({ withSearch: true });
      const search = page.getByRole('searchbox', { name: 'Search' });

      await userEvent.type(search, 'lamp');
      await waitUntil(() => polite() === '1 result', 3000);
      expect(polite()).toBe('1 result');
      await userEvent.type(search, 'zzz');
      await waitUntil(() => polite() === 'No results', 3000);
      expect(polite()).toBe('No results');
    });

    it('says the count of the latest search, not of an earlier one', async () => {
      await mount({
        data: [],
        dataSource: async ({ globalFilter }) => {
          await new Promise((r) => setTimeout(r, globalFilter === 'a' ? 300 : 80));
          return { rows: PRODUCTS, total: globalFilter === 'a' ? 40 : 3 };
        },
      });
      await waitUntil(() => el.visibleRows.length > 0 && !el.loading);
      const said = new Set<string>();
      const observer = new MutationObserver(() => said.add(polite()));
      observer.observe(shadow(), { subtree: true, childList: true, characterData: true });

      el.globalFilter = 'a';
      await new Promise((r) => setTimeout(r, 400));
      el.globalFilter = 'ab';
      await waitUntil(() => polite() === '3 results', 3000);
      observer.disconnect();

      expect([...said].filter(Boolean)).toEqual(['3 results']);
    });

    it('says a load that lasts, then its number of rows (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount({ data: [] });

      el.loading = true;
      await waitUntil(() => polite() === 'Loading', 3000);
      expect(polite()).toBe('Loading');
      el.data = PRODUCTS;
      el.loading = false;
      await waitUntil(() => polite() === '3 results', 3000);
      expect(polite()).toBe('3 results');
    });

    it('says the new page in a live region (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount({ data: MANY, pageSize: 10 });
      const status = shadow().querySelector('.pager [aria-live="polite"]')!;

      await userEvent.click(page.getByRole('button', { name: 'Next' }));
      await settle();

      expect(status.isConnected).toBe(true);
      expect(status.textContent.trim()).toBe('Page 2 of 3');
    });
  });

  describe('Display settings', () => {
    afterEach(async () => {
      await emulateForcedColors(false);
      await emulateReducedMotion(false);
    });

    it('keeps its glyphs visible in forced colors (WCAG 1.4.11 / RGAA 3.3)', async () => {
      await mount({
        data: [{ ...PRODUCTS[0], variants: [PRODUCTS[1]] }],
        subRowsKey: 'variants',
        withColumnManager: true,
        columns: [
          { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true, filter: 'text' } },
          { accessorKey: 'status', header: 'Status', meta: { filter: 'select' } },
        ],
      });
      await emulateForcedColors(true);
      const probe = document.createElement('div');
      probe.style.color = 'ButtonText';
      document.body.append(probe);
      const text = getComputedStyle(probe).color;
      probe.remove();

      for (const selector of [
        '.expander',
        '.move',
        'th > .filter-button',
        '.filter-menu > .filter-button',
      ]) {
        const glyph = getComputedStyle(shadow().querySelector(selector)!, '::before');
        expect([selector, glyph.backgroundColor]).toEqual([selector, text]);
      }
    });

    it('stops its animations under reduced motion (WCAG 2.3.3)', async () => {
      await mount({
        data: [{ ...PRODUCTS[0], variants: [PRODUCTS[1]] }],
        subRowsKey: 'variants',
      });
      await emulateReducedMotion(true);
      const chevron = getComputedStyle(shadow().querySelector('.expander')!, '::before');
      expect(chevron.transitionDuration).toBe('0s');

      el.data = [];
      el.loading = true;
      await settle();
      const placeholder = getComputedStyle(shadow().querySelector('.placeholder')!);
      expect(placeholder.animationName).toBe('none');
    });
  });

  describe('Keyboard interaction (APG sortable table)', () => {
    it('scrolls with the arrow keys, from a named region (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount({ data: MANY, columns: COLUMNS.map((c) => ({ ...c, enableSorting: false })) });
      expect(await page.getByRole('region', { name: 'Products' }).query()).toBeNull();
      el.style.setProperty('--max-height', '12rem');
      await waitUntil(() => shadow().querySelector('[role="region"]') !== null);

      await tabInto(document.body);
      const scroller = (await page
        .getByRole('region', { name: 'Products' })
        .element()) as HTMLElement;
      expect(deepActiveElement()).toBe(scroller);
      await userEvent.keyboard('{ArrowDown}');
      await waitUntil(() => scroller.scrollTop > 0);
      expect(scroller.scrollTop).toBeGreaterThan(0);
    });

    it('names the region after the caption', async () => {
      await mount({ data: MANY, label: '' }, '<span slot="caption">Stock</span>');
      el.style.setProperty('--max-height', '12rem');
      await waitUntil(() => shadow().querySelector('[role="region"]') !== null);

      expect(await page.getByRole('region', { name: 'Stock' }).query()).toBeTruthy();
    });

    it('selects a range with Shift + Space (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount({ selection: 'multiple' });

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
    it('keeps a focused header clear of the pinned columns (WCAG 2.4.11)', async () => {
      const keys = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
      await mount({
        columns: [
          {
            accessorKey: 'sku',
            header: 'SKU',
            meta: { rowHeader: true, pinned: 'start', width: '10rem' },
          },
          ...keys.map((id) => ({ id, header: `Column ${id}`, accessorFn: () => id })),
        ],
      });
      const pinnedEdge = () =>
        shadow().querySelector('thead th[data-pinned]')!.getBoundingClientRect().right;

      await userEvent.click(page.getByRole('button', { name: 'Column h' }));
      for (const key of keys.slice(0, -1)) {
        await userEvent.tab({ shift: true });
        const left = deepActiveElement()!.getBoundingClientRect().left;
        expect([key, left >= pinnedEdge() - 1]).toEqual([key, true]);
      }
    });

    it('leaves the rows where the browser puts them when a header takes focus', async () => {
      await mount({ data: MANY });
      el.style.setProperty('--max-height', '12rem');
      await settle();
      const scroller = shadow().querySelector<HTMLElement>('.scroller')!;
      scroller.scrollTop = 600;
      scroller.focus();

      // The browser scrolls on its own when a header takes focus, and in WebKit
      // the first Tab sometimes stays on the scroller: read the position on each
      // side of the table's listener, so only a move of its own can show.
      let before = 0;
      const moves: [header: string | undefined, by: number][] = [];
      scroller.addEventListener('focusin', () => (before = scroller.scrollTop), true);
      shadow().addEventListener('focusin', (e) =>
        moves.push([(e.target as HTMLElement).textContent?.trim(), scroller.scrollTop - before]),
      );
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();

      expect(moves.length).toBeGreaterThan(0);
      expect(moves.filter(([, by]) => by !== 0)).toEqual([]);
    });

    it('keeps focus on the sort button after sorting (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount();

      await userEvent.click(page.getByRole('button', { name: 'Name' }));
      await settle();

      expect(deepActiveElement()?.textContent?.trim()).toBe('Name');
    });

    it('leaves focus where it was when a cell is clicked', async () => {
      await mount();

      await userEvent.click(page.getByRole('cell', { name: 'Office chair' }));

      expect(deepActiveElement()).toBe(document.body);
    });

    it('rings the whole table, clear of its sticky header, when show more hands it focus (WCAG 2.4.7 / RGAA 10.7)', async () => {
      await mount({ data: MANY, pageSize: 20, pager: 'show-more' });
      // From the last sort button, Tab reaches show more with the keyboard.
      await userEvent.click(page.getByRole('button', { name: 'In stock' }));
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await settle();

      const table = shadow().querySelector('table')!;
      expect(deepActiveElement()).toBe(table);
      expect(getComputedStyle(table).outlineStyle).toBe('none');
      expect(getComputedStyle(shadow().querySelector('.scroller')!).outlineStyle).toBe('solid');
    });

    it('stops focusing the table on click once show more has handed it focus', async () => {
      await mount({ data: MANY, pageSize: 20, pager: 'show-more' });
      await userEvent.click(page.getByRole('button', { name: 'Show more' }));
      await settle();
      await userEvent.tab();

      await userEvent.click(page.getByRole('cell', { name: 'Product 1', exact: true }));

      expect(deepActiveElement()).toBe(document.body);
    });

    it('reaches header buttons, then expand buttons, in reading order (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount({ rowDetail: true });
      // Tab starts from a click before the table: WebKit otherwise starts from
      // wherever the previous test left off.
      const before = document.createElement('p');
      before.textContent = 'Before the table';
      el.before(before);
      await userEvent.click(page.getByText('Before the table'));

      const names: string[] = [];
      for (let i = 0; i < 4; i++) {
        // oxlint-disable-next-line eslint/no-await-in-loop -- each Tab depends on the previous focus.
        await userEvent.tab();
        const active = deepActiveElement() as HTMLElement;
        names.push(active.getAttribute('aria-label') ?? active.textContent?.trim() ?? '');
      }
      before.remove();
      expect(names).toEqual(['SKU', 'Name', 'In stock', 'Expand']);
    });
  });
});
