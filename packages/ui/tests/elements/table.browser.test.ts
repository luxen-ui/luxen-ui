// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS import below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { emulateForcedColors, emulatePrint } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';

// `.l-table` ships no JavaScript: the sort state is a platform state
// (`aria-sort`). What is under test is what a user sees and can reach
// once the stylesheet is applied — so the real stylesheet is loaded, and
// assertions read the painted result.
import '../../src/css/preset.css';
import '../../src/elements/button/button.css';
import '../../src/elements/table/table.css';

let host: HTMLElement;

afterEach(() => host?.remove());

function mount(html: string): HTMLElement {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

const ROWS = `
  <tr id="row-9f1c">
    <th scope="row">SKU-1042</th>
    <td class="item">Desk lamp</td>
    <td data-align="end">4 210</td>
  </tr>
  <tr id="row-1a2b">
    <th scope="row">SKU-2087</th>
    <td class="item">Office chair</td>
    <td data-align="end">12 004</td>
  </tr>`;

const TABLE = (attrs = '', rows = ROWS) => `
  <table class="l-table" ${attrs}>
    <caption>Products</caption>
    <thead>
      <tr>
        <th scope="col" aria-sort="ascending"><button type="button">SKU</button></th>
        <th scope="col"><button type="button">Name</button></th>
        <th scope="col" data-align="end"><button type="button">In stock</button></th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;

const cell = <T extends HTMLElement = HTMLElement>(selector: string) =>
  host.querySelector<T>(selector)!;
const style = (el: Element, pseudo?: string) => getComputedStyle(el, pseudo);
/** The rules above and below a cell. */
const rules = (selector: string) => [
  style(cell(selector)).borderTopWidth,
  style(cell(selector)).borderBottomWidth,
];
const height = (el: Element) => Math.round(el.getBoundingClientRect().height);
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

/** What a token resolves to here, read through a property of the same kind. */
function token(
  name: string,
  property: 'backgroundColor' | 'borderTopLeftRadius' = 'backgroundColor',
) {
  const probe = document.createElement('div');
  probe.style.setProperty(
    property === 'backgroundColor' ? 'background-color' : 'border-top-left-radius',
    `var(${name})`,
  );
  host.append(probe);
  const value = getComputedStyle(probe)[property];
  probe.remove();
  return value;
}

function textRect(el: Element) {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect();
}

describe('A plain table reads as a data table', () => {
  it('keeps its caption, column headers and row headers', async () => {
    mount(TABLE());

    expect(await page.getByRole('table', { name: 'Products' }).query()).toBeTruthy();
    expect(
      await page.getByRole('columnheader', { name: 'Name', exact: true }).query(),
    ).toBeTruthy();
    expect(await page.getByRole('rowheader', { name: 'SKU-1042' }).query()).toBeTruthy();
  });

  it('paints the table on the surface', () => {
    mount(TABLE());

    expect(style(host.querySelector('table')!).backgroundColor).not.toMatch(
      /rgba\(0, 0, 0, 0\)|transparent/,
    );
  });

  it('reads a row header as data, not as a column title', () => {
    mount(TABLE());

    expect(style(cell('tbody th')).fontWeight).toBe(style(cell('tbody .item')).fontWeight);
  });

  it('draws one rule between two rows, none under the header or the last row', () => {
    mount(TABLE());

    expect(rules('#row-9f1c .item')).toEqual(['0px', '0px']);
    expect(rules('#row-1a2b .item')).toEqual(['1px', '0px']);
    expect(style(cell('#row-9f1c .item')).borderRightWidth).toBe('0px');
  });

  it('draws no rule along the frame when the first or last rows are hidden', () => {
    const hidden = '<tr hidden><th scope="row">SKU-0</th><td>Hidden</td><td></td></tr>';
    mount(TABLE('', hidden + ROWS + hidden));

    expect(rules('#row-9f1c .item')).toEqual(['0px', '0px']);
    expect(rules('#row-1a2b .item')).toEqual(['1px', '0px']);
  });

  it.each(['hidden', 'style="display: none"'])(
    'draws no rule under the header when the first row or group is hidden — %s',
    (attr: string) => {
      const first = `<tr ${attr}><th scope="row">SKU-0</th><td>Hidden</td><td></td></tr>`;
      mount(TABLE('', first + ROWS));
      expect(rules('#row-9f1c .item')).toEqual(['0px', '0px']);
      host.remove();

      mount(TABLE('', ROWS));
      cell('thead').insertAdjacentHTML(
        'afterend',
        `<tbody></tbody><tbody ${attr}><tr><td>Hidden</td></tr></tbody>`,
      );
      expect(rules('#row-9f1c .item')).toEqual(['0px', '0px']);
      expect(rules('#row-1a2b .item')).toEqual(['1px', '0px']);
    },
  );

  it('draws no rule under a cell that spans down to the last row', () => {
    mount(`<table class="l-table"><tbody>
      <tr><th scope="rowgroup" rowspan="2" class="span">North</th><td>Paris</td></tr>
      <tr><td>Lille</td></tr>
    </tbody></table>`);

    expect(rules('.span')).toEqual(['0px', '0px']);
  });

  it('leaves a table nested in a cell to its own styles', () => {
    mount(`<table class="l-table"><tbody><tr><td>
      <table><tbody><tr><td class="inner">nested</td></tr></tbody></table>
    </td></tr></tbody></table>`);

    expect(style(cell('.inner')).borderBottomWidth).toBe('0px');
  });
});

describe('Rows follow the control size scale', () => {
  const ONE_ROW = (attrs = '', content = 'SKU-1042') =>
    `<table class="l-table" ${attrs}><tbody><tr><td>${content}</td><td>2b</td></tr></tbody></table>`;

  it('gives each size its own minimum row height', () => {
    mount(`${ONE_ROW('data-size="sm"')}${ONE_ROW()}${ONE_ROW('data-size="lg"')}`);

    const [sm, md, lg] = [...host.querySelectorAll('td:first-child')].map(height);
    expect(sm).toBe(40);
    expect(md).toBe(44);
    expect(lg).toBe(48);
  });

  it('holds a button of the same size without growing', () => {
    mount(
      ONE_ROW(
        'data-size="sm"',
        '<button type="button" class="l-button" data-size="sm">Open</button>',
      ),
    );

    expect(height(cell('td'))).toBe(40);
  });

  it('lets content taller than the row grow it', () => {
    mount(ONE_ROW('data-size="sm"', 'SKU-1042<br>second line<br>third line'));

    expect(height(cell('td'))).toBeGreaterThan(40);
  });
});

describe('Columns align as asked, and figures line up', () => {
  it('aligns a column to the end or the centre with data-align', () => {
    mount(
      TABLE().replace(
        '<td class="item">Desk lamp</td>',
        '<td class="item" data-align="center">Desk lamp</td>',
      ),
    );

    expect(style(cell('tbody [data-align="end"]')).textAlign).toBe('end');
    expect(style(cell('tbody [data-align="center"]')).textAlign).toBe('center');
    expect(style(cell('#row-1a2b .item')).textAlign).toBe('start');
  });

  it('sets digits in tabular figures across the table', () => {
    mount(TABLE());

    expect(style(cell('tbody .item')).fontVariantNumeric).toBe('tabular-nums');
  });

  it('puts end-aligned figures on the left in a right-to-left table', () => {
    mount(`<div dir="rtl">${TABLE()}</div>`);

    const number = cell('tbody [data-align="end"]');
    const text = textRect(number);
    const box = number.getBoundingClientRect();
    expect(text.left - box.left).toBeLessThan(box.right - text.right);
  });

  it('keeps an end-aligned header label flush with its figures, the sort glyph before it', () => {
    mount(TABLE());

    const header = cell('thead [data-align="end"]');
    const label = textRect(header.querySelector('button')!);
    const box = header.getBoundingClientRect();
    const padding = Number.parseFloat(style(header).paddingRight);
    // Within half a pixel: Linux font metrics land a fraction below 0, which
    // Math.round makes -0, and toBe(0) tells -0 from 0.
    expect(Math.abs(box.right - padding - label.right)).toBeLessThan(0.5);
  });
});

describe('The header stays in view', () => {
  it('sticks to the top of its scroll container, opaque over the rows', async () => {
    mount(
      `<div class="scroller" style="overflow: auto; block-size: 90px">${TABLE('', ROWS + ROWS.replace(/row-/g, 'more-'))}</div>`,
    );
    const scroller = cell('.scroller');
    const header = cell('thead th:nth-child(3)');

    scroller.scrollTop = 40;
    await frame();

    expect(Math.round(header.getBoundingClientRect().top)).toBe(
      Math.round(scroller.getBoundingClientRect().top),
    );
    expect(style(header).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  // A pivot table: the corner is a `<td>`, and the header takes two rows.
  const PIVOT = `
    <div class="scroller" style="overflow: auto; block-size: 130px">
      <table class="l-table" aria-label="Units by half-year">
        <thead>
          <tr><td class="corner" rowspan="2"></td><th scope="colgroup" colspan="2" class="year">2026</th></tr>
          <tr><th scope="col" class="half">H1</th><th scope="col">H2</th></tr>
        </thead>
        <tbody>
          ${Array.from({ length: 8 }, (_, i) => `<tr><th scope="row"><button type="button" class="raised" style="position: relative; z-index: 5">Site ${i}</button></th><td>1</td><td>2</td></tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  async function scrollPivot() {
    mount(PIVOT);
    cell('.scroller').scrollTop = 60;
    await frame();
    return cell('.scroller').getBoundingClientRect();
  }

  it('keeps the rows of a header on several rows one under the other', async () => {
    const box = await scrollPivot();
    const year = cell('.year').getBoundingClientRect();

    expect(Math.round(year.top)).toBe(Math.round(box.top));
    expect(Math.round(cell('.half').getBoundingClientRect().top)).toBe(Math.round(year.bottom));
  });

  it('keeps an empty `<td>` corner in view, filled like the headers', async () => {
    const box = await scrollPivot();
    const corner = cell('.corner');

    expect(Math.round(corner.getBoundingClientRect().top)).toBe(Math.round(box.top));
    expect(style(corner).backgroundColor).toBe(style(cell('.year')).backgroundColor);
  });

  it('covers a control raised by a z-index in a row', async () => {
    await scrollPivot();
    const corner = cell('.corner').getBoundingClientRect();
    const under = [...host.querySelectorAll('.raised')]
      .map((el) => el.getBoundingClientRect())
      .find((rect) => rect.top > corner.top && rect.bottom < corner.bottom)!;

    const hit = document.elementFromPoint(under.x + under.width / 2, under.y + under.height / 2);
    expect(hit).toBe(cell('.corner'));
  });
});

describe('A scroll container holds a table larger than its place', () => {
  const SCROLLER = (attrs = '', table = TABLE('', ROWS.repeat(4))) =>
    `<div class="l-table-scroller" tabindex="0" role="region" aria-label="Products" ${attrs}>${table}</div>`;
  const scroller = () => cell('.l-table-scroller');

  it('carries the frame in place of the table', () => {
    mount(SCROLLER());

    expect(style(scroller()).borderTopColor).toBe(token('--l-color-border'));
    expect(style(scroller()).borderTopLeftRadius).toBe(
      token('--l-radius-lg', 'borderTopLeftRadius'),
    );
    expect(style(cell('table')).borderTopWidth).toBe('0px');
    expect(style(cell('table')).borderTopLeftRadius).toBe('0px');
    expect(style(cell('thead th')).borderTopLeftRadius).toBe('0px');
    expect(style(cell('tbody tr:last-child th')).borderBottomLeftRadius).toBe('0px');
  });

  it('reads the frame properties set on it, not the ones of an ancestor', () => {
    mount(
      `<div style="--border-color: rgb(200, 0, 0); --border-radius: 0px">${SCROLLER('style="--border-color: rgb(0, 0, 200)"')}</div>`,
    );

    expect(style(scroller()).borderTopColor).toBe('rgb(0, 0, 200)');
    expect(style(scroller()).borderTopLeftRadius).toBe(
      token('--l-radius-lg', 'borderTopLeftRadius'),
    );
  });

  it('shows every row on paper, whatever height the page gave it', async () => {
    // Unlayered, as strong as a page's own rule.
    mount(`${SCROLLER('style="max-block-size: 100px"')}<p class="after">After</p>`);
    await emulatePrint(true);
    try {
      expect(cell('.after').getBoundingClientRect().top).toBeGreaterThanOrEqual(
        cell('table').getBoundingClientRect().bottom,
      );
      expect(style(cell('table')).borderTopWidth).toBe('1px');
    } finally {
      await emulatePrint(false);
    }
  });

  it('scrolls a wide table inside its frame, not with the page (WCAG 1.4.10 / RGAA 10.11)', () => {
    mount(`<div style="inline-size: 200px">${SCROLLER()}</div>`);

    expect(host.firstElementChild!.scrollWidth).toBe(200);
    expect(scroller().scrollWidth).toBeGreaterThan(scroller().clientWidth);
  });
});

describe('Row groups and totals are set apart', () => {
  const GROUPED = `
    <table class="l-table">
      <thead><tr><th scope="col">Warehouse</th><th scope="col" data-align="end">Units</th></tr></thead>
      <tbody class="north"><tr><th scope="row">North</th><td data-align="end">48,200</td></tr></tbody>
      <tbody class="south"><tr><th scope="row">South</th><td data-align="end">21,350</td></tr></tbody>
      <tfoot><tr><th scope="row">Total</th><td data-align="end">69,550</td></tr></tfoot>
    </table>`;

  it('separates one row group from the next', () => {
    mount(GROUPED);

    expect(rules('.north th')).toEqual(['0px', '0px']);
    expect(rules('.south th')).toEqual(['1px', '0px']);
  });

  it('draws one stronger rule above the totals', () => {
    mount(GROUPED);

    expect(rules('tfoot th')).toEqual(['1px', '0px']);
    expect(style(cell('tfoot th')).borderTopColor).toBe(token('--l-color-border'));
    expect(style(cell('tfoot th')).borderTopColor).not.toBe(
      style(cell('.south th')).borderTopColor,
    );
  });

  it('keeps a row in one piece on a printed page', () => {
    mount(GROUPED);

    expect(style(cell('.north tr')).breakInside).toBe('avoid');
  });
});

describe('The table sits in a rounded frame', () => {
  it('draws a border with rounded corners around the table', () => {
    mount(TABLE());
    const table = style(cell('table'));

    expect([table.borderTopWidth, table.borderTopStyle]).toEqual(['1px', 'solid']);
    expect(table.borderTopColor).toBe(token('--l-color-border'));
    expect(table.borderTopLeftRadius).toBe(token('--l-radius-lg', 'borderTopLeftRadius'));
  });

  it('fills the header row, following the rounded corners', () => {
    mount(TABLE());
    const first = style(cell('thead th:first-child'));

    expect(first.backgroundColor).toBe(token('--l-color-bg-fill-neutral-soft'));
    expect(first.borderTopLeftRadius).not.toBe('0px');
  });

  it('rounds the tint of the last row shown like the frame', () => {
    mount(TABLE('', `${ROWS}<tr hidden><td>Hidden</td></tr>`));
    const corner = style(cell('thead th:first-child')).borderTopLeftRadius;

    expect(style(cell('#row-1a2b th')).borderBottomLeftRadius).toBe(corner);
    expect(style(cell('#row-1a2b td:last-child')).borderBottomRightRadius).toBe(corner);
    expect(style(cell('#row-1a2b .item')).borderBottomLeftRadius).toBe('0px');
    expect(style(cell('#row-9f1c th')).borderBottomLeftRadius).toBe('0px');
  });

  it('rounds the tint of the last row shown when the last group is hidden', () => {
    mount(TABLE());
    cell('table').insertAdjacentHTML('beforeend', '<tbody hidden><tr><td>Hidden</td></tr></tbody>');

    expect(style(cell('#row-1a2b th')).borderBottomLeftRadius).not.toBe('0px');
  });

  it('rounds the tint of the first row in a table with no header', () => {
    mount(`<table class="l-table"><tbody>${ROWS}</tbody></table>`);

    expect(style(cell('#row-9f1c th')).borderTopLeftRadius).not.toBe('0px');
    expect(style(cell('#row-1a2b th')).borderTopLeftRadius).toBe('0px');
  });

  it('rounds no cell in the middle of the last row, beside a cell spanning into it', () => {
    mount(`<table class="l-table"><tbody>
      <tr><th scope="rowgroup" rowspan="2">North</th><td>Paris</td></tr>
      <tr><td class="middle">Lille</td></tr>
    </tbody></table>`);

    expect(style(cell('.middle')).borderBottomLeftRadius).toBe('0px');
  });

  it('reads the CSS custom properties set on the table', () => {
    mount(
      TABLE(
        'style="--border-color: rgb(200, 0, 0); --border-radius: 0px; --header-background-color: rgb(0, 0, 200)"',
      ),
    );

    expect(style(cell('table')).borderTopColor).toBe('rgb(200, 0, 0)');
    expect(style(cell('table')).borderTopLeftRadius).toBe('0px');
    expect(style(cell('thead th')).backgroundColor).toBe('rgb(0, 0, 200)');
  });

  it('keeps its own look in a container that sets the same CSS custom properties', () => {
    // As `.l-disclosure[data-variant='bordered']` does for itself.
    mount(
      `<div style="--border-color: rgb(200, 0, 0); --border-radius: 0px; --header-background-color: rgb(0, 0, 200)">${TABLE()}</div>`,
    );

    expect(style(cell('table')).borderTopColor).toBe(token('--l-color-border'));
    expect(style(cell('table')).borderTopLeftRadius).toBe(
      token('--l-radius-lg', 'borderTopLeftRadius'),
    );
    expect(style(cell('thead th')).backgroundColor).toBe(token('--l-color-bg-fill-neutral-soft'));
  });

  it('keeps its CSS custom properties away from the content of its cells', () => {
    // A badge reads the same names, with its own defaults.
    const PROBE =
      'border: 1px solid var(--border-color, rgb(1, 2, 3)); border-radius: var(--border-radius, 3px); background-color: var(--background-color, rgb(4, 5, 6))';
    mount(
      TABLE(
        'style="--border-color: rgb(200, 0, 0); --border-radius: 0px; --background-color: rgb(0, 0, 200)"',
        `<tr><th scope="row">SKU-1042</th><td><span class="probe" style="${PROBE}">Active</span></td><td></td></tr>`,
      ),
    );
    const probe = style(cell('.probe'));

    expect(probe.borderTopColor).toBe('rgb(1, 2, 3)');
    expect(probe.borderTopLeftRadius).toBe('3px');
    expect(probe.backgroundColor).toBe('rgb(4, 5, 6)');
  });
});

describe('A row under the pointer takes a tint', () => {
  it('tints every cell of the hovered body row', async () => {
    mount(TABLE());

    await userEvent.hover(cell('#row-9f1c td.item'));

    expect(style(cell('#row-9f1c th')).backgroundImage).toContain('gradient');
    expect(style(cell('#row-1a2b th')).backgroundImage).toBe('none');
  });

  it('takes the tint from --row-background-color-hover', async () => {
    mount(TABLE('style="--row-background-color-hover: rgb(0, 150, 0)"'));

    await userEvent.hover(cell('#row-9f1c td.item'));

    expect(style(cell('#row-9f1c td.item')).backgroundImage).toContain('rgb(0, 150, 0)');
  });

  it('leaves the header row untinted', async () => {
    mount(TABLE());

    await userEvent.hover(cell('thead th'));

    expect(style(cell('thead th')).backgroundImage).toBe('none');
  });
});

describe('Rows alternate when the table is striped', () => {
  const FOUR = `${ROWS}
  <tr hidden><th scope="row">SKU-0001</th><td class="item">Hidden</td><td data-align="end">0</td></tr>
  <tr id="row-3c4d"><th scope="row">SKU-3310</th><td class="item">Bookshelf</td><td data-align="end">7</td></tr>
  <tr id="row-5e6f"><th scope="row">SKU-4421</th><td class="item">Monitor arm</td><td data-align="end">31</td></tr>`;

  it('leaves the rows plain by default', () => {
    mount(TABLE('', FOUR));

    expect(style(cell('#row-1a2b td.item')).backgroundImage).toBe('none');
  });

  it('tints every other row shown with --row-stripe-color', () => {
    mount(TABLE('style="--row-stripe-color: rgb(0, 150, 0)"', FOUR));

    // The hidden row does not count: the stripes follow the rows on screen.
    const striped = ['#row-1a2b', '#row-5e6f'];
    const plain = ['#row-9f1c', '#row-3c4d'];
    for (const row of striped)
      expect(style(cell(`${row} td.item`)).backgroundImage).toContain('rgb(0, 150, 0)');
    for (const row of plain) expect(style(cell(`${row} td.item`)).backgroundImage).toBe('none');
  });

  it('keeps the stripe under the hover tint', async () => {
    mount(
      TABLE(
        'style="--row-stripe-color: rgb(0, 150, 0); --row-background-color-hover: rgb(0, 0, 200)"',
        FOUR,
      ),
    );

    await userEvent.hover(cell('#row-1a2b td.item'));

    const image = style(cell('#row-1a2b td.item')).backgroundImage;
    expect(image.indexOf('rgb(0, 0, 200)')).toBeGreaterThanOrEqual(0);
    expect(image.indexOf('rgb(0, 150, 0)')).toBeGreaterThan(image.indexOf('rgb(0, 0, 200)'));
  });

  it('keeps the stripe of a row out of a table nested in it', async () => {
    const inner = `<table class="l-table"><tbody>
      <tr id="inner-row"><th scope="row">Part</th><td class="inner">Lamp shade</td></tr>
    </tbody></table>`;
    mount(TABLE('style="--row-stripe-color: rgb(0, 150, 0)"', FOUR.replace('Office chair', inner)));

    await userEvent.hover(cell('#inner-row td.inner'));

    expect(style(cell('#inner-row td.inner')).backgroundImage).toContain('gradient');
    expect(style(cell('#inner-row td.inner')).backgroundImage).not.toContain('rgb(0, 150, 0)');
  });
});

describe('Sortable headers show their state', () => {
  it('tints a sort button under the pointer', async () => {
    mount(TABLE());
    const button = page.getByRole('button', { name: 'Name', exact: true }).element();

    await userEvent.hover(button);
    // The tint fades in.
    const hover = token('--l-color-bg-state-hover');
    await waitUntil(() => style(button).backgroundColor === hover).catch(() => {});

    expect(style(button).backgroundColor).toBe(hover);
  });

  it('keeps a column title flush with the cells under it', () => {
    mount(TABLE());
    const title = textRect(page.getByRole('button', { name: 'Name', exact: true }).element());
    const value = textRect(cell('td.item'));

    expect(Math.round(title.left)).toBe(Math.round(value.left));
  });

  it('shows the sorted column in full and the others in a quieter glyph', () => {
    mount(TABLE());

    const sorted = style(cell('th[aria-sort] > button'), '::after').backgroundColor;
    const other = style(
      page.getByRole('button', { name: 'Name', exact: true }).element(),
      '::after',
    );
    expect(other.backgroundColor).not.toBe(sorted);
    expect(other.opacity).toBe('1');
  });

  it('styles a header link the same way, for pages that sort on the server', () => {
    mount(TABLE().replace('<button type="button">Name</button>', '<a href="?sort=name">Name</a>'));

    const link = page.getByRole('link', { name: 'Name', exact: true }).element();
    expect(style(link, '::after').content).not.toBe('none');
    expect(style(link).textDecorationLine).toBe('none');
  });

  it('leaves an .l-button in a header to its own look, with no sort glyph', () => {
    mount(
      TABLE().replace(
        '<button type="button">Name</button>',
        '<button type="button" class="l-button" data-size="sm">Columns</button>',
      ),
    );

    const button = page.getByRole('button', { name: 'Columns' }).element();
    expect(style(button).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(style(button, '::after').maskImage).toBe('none');
  });

  it.each(['disabled', 'aria-disabled="true"'])(
    'dims the button of a column that cannot be sorted, with no hover tint — %s',
    async (attr: string) => {
      mount(
        TABLE().replace(
          '<button type="button">Name</button>',
          `<button type="button" style="transition: none" ${attr}>Name</button>`,
        ),
      );
      const button = page.getByRole('button', { name: 'Name', exact: true }).element();

      // `force`: the driver waits for a disabled button to be enabled.
      await userEvent.hover(button, { force: true });

      expect(style(button).cursor).toBe('not-allowed');
      expect(style(button).opacity).toBe('0.4');
      expect(style(button).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    },
  );

  it('keeps the focus ring of an `aria-disabled` sort button at full strength', async () => {
    mount(
      TABLE().replace(
        '<button type="button">SKU</button>',
        '<button type="button" aria-disabled="true">SKU</button>',
      ),
    );
    const enabled = style(page.getByRole('button', { name: 'Name', exact: true }).element()).color;

    await tabInto(host);

    const button = page.getByRole('button', { name: 'SKU', exact: true }).element();
    expect(document.activeElement).toBe(button);
    expect(style(button).opacity).toBe('1');
    expect(style(button).color).not.toBe(enabled);
  });

  it('draws the Luxen focus ring on a header button reached by keyboard (WCAG 2.4.7 / RGAA 10.7)', async () => {
    mount(TABLE());

    await tabInto(host);

    const button = page.getByRole('button', { name: 'SKU', exact: true }).element();
    expect(document.activeElement).toBe(button);
    expect(style(button).outlineStyle).toBe('solid');
  });
});

// ---------------------------------------------------------------------------
// Accessibility — what the stylesheet adds to a native table. The table, its
// headers and `aria-sort` are the page's own markup and the browser's job.
// ---------------------------------------------------------------------------

/** Relative luminance of an opaque `rgb()` / `oklch()` computed color. */
function luminance(color: string): number {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('Accessibility', () => {
  const unsorted = () => page.getByRole('button', { name: 'Name', exact: true }).element();
  const sorted = () => page.getByRole('button', { name: 'SKU', exact: true }).element();

  describe('Focus and keyboard', () => {
    const SCROLLER = `
      <div class="l-table-scroller" tabindex="0" role="region" aria-label="Products" style="max-block-size: 140px">
        ${TABLE(
          '',
          Array.from(
            { length: 10 },
            (_, i) =>
              `<tr><th scope="row"><button type="button" class="l-button">Open ${i}</button></th><td>Lamp</td><td>1</td></tr>`,
          ).join(''),
        )}
      </div>`;

    it('draws the focus ring on a scroll container reached by keyboard (WCAG 2.4.7 / RGAA 10.7)', async () => {
      mount(SCROLLER);

      await tabInto(host);

      expect(document.activeElement).toBe(cell('.l-table-scroller'));
      expect(style(cell('.l-table-scroller')).outlineStyle).toBe('solid');
    });

    it('scrolls a focused control clear of the sticky header (WCAG 2.4.11)', async () => {
      mount(SCROLLER);
      const scroller = cell('.l-table-scroller');
      const button = host.querySelectorAll<HTMLElement>('tbody button')[2];
      // Just under the top edge: in view for the browser, hidden by the header.
      scroller.scrollTop +=
        button.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 2;
      await frame();

      button.focus();
      await frame();

      expect(document.activeElement!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        cell('thead').getBoundingClientRect().bottom,
      );
    });
  });

  describe('Display', () => {
    it.each(['sm', 'md', 'lg'])(
      'gives a sort button a 24px target — %s (WCAG 2.5.8)',
      (size: string) => {
        mount(TABLE(`data-size="${size}"`));
        const box = sorted().getBoundingClientRect();

        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
      },
    );

    it.each(['light', 'dark'])(
      'keeps header and cell text at 4.5:1 on the table — %s (WCAG 1.4.3 / RGAA 3.2)',
      (scheme: string) => {
        mount(`<div style="color-scheme: ${scheme}">${TABLE()}</div>`);
        const header = style(cell('thead th')).backgroundColor;
        const surface = style(cell('table')).backgroundColor;
        expect(contrast(style(unsorted()).color, header)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(style(cell('td.item')).color, surface)).toBeGreaterThanOrEqual(4.5);
      },
    );

    it.each(['light', 'dark'])(
      'keeps the glyph of an unsorted column at 3:1 on the header — %s (WCAG 1.4.11 / RGAA 3.3)',
      (scheme: string) => {
        mount(`<div style="color-scheme: ${scheme}">${TABLE()}</div>`);
        const surface = style(cell('thead th')).backgroundColor;
        expect(
          contrast(style(unsorted(), '::after').backgroundColor, surface),
        ).toBeGreaterThanOrEqual(3);
      },
    );

    it('shows the sort direction by the shape of the glyph, not by its color (WCAG 1.4.1 / RGAA 3.1)', () => {
      mount(TABLE());
      const ascending = style(sorted(), '::after').maskImage;
      expect(ascending).not.toBe(style(unsorted(), '::after').maskImage);

      cell('th[aria-sort]').setAttribute('aria-sort', 'descending');
      expect(style(sorted(), '::after').maskImage).not.toBe(ascending);
    });

    // WebKit has no forced colors mode.
    it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
      'keeps the sort glyph in forced colors, in a system text color (WCAG 1.4.11 / RGAA 3.3)',
      async () => {
        mount(
          TABLE().replace('<button type="button">Name</button>', '<a href="?sort=name">Name</a>'),
        );
        await emulateForcedColors(true);
        try {
          const link = page.getByRole('link', { name: 'Name', exact: true }).element();
          // Forced colors paint the table in the page color: a glyph left to
          // `background-color: currentColor` takes it too, and disappears.
          const canvas = style(cell('table')).backgroundColor;
          expect(style(sorted(), '::after').backgroundColor).toBe(style(sorted()).color);
          expect(style(link, '::after').backgroundColor).not.toBe(canvas);
        } finally {
          await emulateForcedColors(false);
        }
      },
    );
  });
});
