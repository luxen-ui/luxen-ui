// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS import below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { userEvent } from './support/user-event.js';
import { deepActiveElement } from './support/a11y.js';
import { waitUntil } from './support/timing.js';
import { waitForEvent } from './support/events.js';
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
    expect(await page.getByRole('checkbox', { name: 'Select SKU-2087-B' }).query()).toBeTruthy();
    expect(await page.getByRole('checkbox', { name: 'Select SKU-1042-W' }).query()).toBeTruthy();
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

  it('lines up a sub-row with its parent', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', expanded: true });

    expect(textStart('SKU-2087-B')).toBe(textStart('SKU-2087'));
  });

  it('indents sub-rows by their depth when --sub-row-indent is set', async () => {
    await mount({ data: NESTED, subRowsKey: 'variants', expanded: true });
    el.style.setProperty('--sub-row-indent', '1rem');

    expect(textStart('SKU-2087-B') - textStart('SKU-2087')).toBe(16);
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

    const cell = await page.getByRole('cell', { name: 'Office chair' }).element();
    expect(getComputedStyle(cell).borderBottomColor).toBe('rgb(200, 0, 0)');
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
    const box = async (name: RegExp) => {
      const inner = await page.getByRole('menuitemcheckbox', { name }).element();
      return getComputedStyle(
        (inner.getRootNode() as ShadowRoot).querySelector('[part~="check"]')!,
      );
    };

    const empty = await box(/active/);
    expect(empty.visibility).toBe('visible');
    expect(empty.borderTopStyle).toBe('solid');
    expect(empty.backgroundImage).toBe('none');
    expect((await box(/archived/)).backgroundImage).toContain('url(');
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
