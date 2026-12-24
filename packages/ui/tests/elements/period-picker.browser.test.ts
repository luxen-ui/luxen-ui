import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { cdp, page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/dialog/index.js';
import '../../src/html/elements/form-field/index.js';
import '../../src/html/elements/period-picker/index.js';
import '../../src/html/elements/popover/index.js';
import { registerTranslation } from '../../src/html/shared/localize.js';
import en from '../../src/html/translations/en.js';
import '../../src/html/translations/fr.js';
import '../../src/html/translations/ko.js';
import type { PeriodPicker } from '../../src/html/elements/period-picker/period-picker.js';
import type { Popover } from '../../src/html/elements/popover/popover.js';
import {
  PeriodChangeEvent,
  resolvePeriod,
} from '../../src/html/elements/period-picker/period-picker.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { deepActiveElement } from './support/a11y.js';
import { waitUntil } from './support/timing.js';

// Drive l-period-picker like a person — clicking tabs, cells and durations,
// pressing grid and tab keys — and assert what they and their screen reader observe:
// the value, the change event, the cells' names and states, and focus.
// `max` pins the latest day, so nothing depends on the clock.

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  vi.restoreAllMocks();
});

type Picker = PeriodPicker & { updateComplete: Promise<unknown> };

/** Mount the markup and open the panel, as a person would before picking. */
async function mount(html: string, { open = true } = {}): Promise<Picker> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-period-picker');
  await settle();
  if (open) await openPanel();
  return picker();
}

/** The field that names the period and opens the panel. */
const trigger = () => page.getByRole('combobox');
const isOpen = () => picker().shadowRoot!.querySelector<Popover>('.popover')!.open;

/** Click the field when the panel is closed: a pick closes it. */
async function openPanel() {
  if (isOpen()) return;
  await userEvent.click(trigger());
  await settle();
}

// A shadow element whose state changes are synchronous: one Lit cycle, then a
// macrotask for the focus moved in `updated()`.
async function settle() {
  await picker()?.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const picker = () => host.querySelector<Picker>('l-period-picker')!;
const cell = (name: string) => page.getByRole('gridcell', { name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const tab = (name: string) => page.getByRole('tab', { name, exact: true });
const field = (name: string) => page.getByLabelText(name, { exact: true });
const fieldValue = (name: string) => field(name).element<HTMLInputElement>().value;

/** The visible line that says which end the next click sets. */
const hint = () => picker().shadowRoot!.querySelector('.hint')!.textContent?.trim();
/** The label of the highlighted field. */
const active = () =>
  picker().shadowRoot!.querySelector('.field[data-active] .field-label')?.textContent?.trim();

/**
 * A finger tap, through the DevTools protocol: a touch start and end, which
 * Chromium turns into pointer events, then emulated mouse events and a click.
 */
async function tap(target: Element) {
  const box = target.getBoundingClientRect();
  // The test page runs in a frame of the runner's page: touch points are in its coordinates.
  const frame = window.frameElement?.getBoundingClientRect();
  const scale = frame ? frame.width / window.innerWidth : 1;
  const x = (frame?.left ?? 0) + (box.left + box.width / 2) * scale;
  const y = (frame?.top ?? 0) + (box.top + box.height / 2) * scale;
  await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  try {
    await cdp().send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp().send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await new Promise((r) => setTimeout(r, 100));
    await settle();
  } finally {
    await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
}

/** Press outside the panel, on a spot nothing covers. */
async function pressOutside() {
  const spot = document.createElement('div');
  spot.style.cssText = 'position: fixed; inset: auto 0 0 auto; width: 20px; height: 20px';
  host.append(spot);
  await userEvent.click(spot);
  await settle();
}

/** Type a date the way a person fills a date field, then settle. */
async function type(name: string, date: string) {
  await userEvent.fill(field(name), date);
  await settle();
}
/** The accessible name of the focused cell or button. */
function focusedName(): string | undefined {
  const el = deepActiveElement();
  return (
    el?.getAttribute('aria-label') ??
    el?.querySelector('.l-visually-hidden')?.textContent ??
    el?.textContent?.trim()
  );
}

// `force`: a person can click a cell marked `aria-disabled`, which Playwright
// otherwise waits on as if it were `disabled`.
async function click(locator: ReturnType<typeof cell>) {
  await openPanel();
  await userEvent.click(locator, { force: true });
  await settle();
}

async function press(key: string) {
  await userEvent.keyboard(key);
  await settle();
}

describe('Picking a calendar period in the year view', () => {
  it('selects a month, a quarter, a half-year or the whole year in one click', async () => {
    const el = await mount(`<l-period-picker max="2026-12-17"></l-period-picker>`);
    await click(cell('October 2026'));
    expect(el.value).toBe('2026-10');
    await click(cell('Q3 2026'));
    expect(el.value).toBe('2026-Q3');
    await click(cell('H1 2026'));
    expect(el.value).toBe('2026-H1');
    await click(cell('Year 2026'));
    expect(el.value).toBe('2026');
  });

  it('names 2026 once, in the year button: the whole year is the Year column', async () => {
    await mount(`<l-period-picker value="2026" max="2026-12-17"></l-period-picker>`);
    const year = cell('Year 2026').element();
    expect(year.getAttribute('aria-selected')).toBe('true');
    expect(year.getAttribute('aria-rowspan')).toBe('4');
    expect(cell('October 2026').element().getAttribute('data-range')).toBe('middle');
  });

  it('fires change with the days the period covers', async () => {
    const el = await mount(`<l-period-picker max="2026-12-17"></l-period-picker>`);
    const changed = waitForEvent(el, 'change');
    await click(cell('Q4 2026'));
    const event = (await changed) as PeriodChangeEvent;
    expect(event).toBeInstanceOf(PeriodChangeEvent);
    expect(event.value).toBe('2026-Q4');
    expect(event.start).toBe('2026-10-01');
    expect(event.end).toBe('2026-12-17');
    expect(event.inProgress).toBe(true);
  });

  it('fills the selected cell and tints the months it covers', async () => {
    await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    const q4 = cell('Q4 2026').element();
    expect(q4.getAttribute('data-range')).toBe('edge');
    for (const month of ['October', 'November', 'December']) {
      expect(cell(`${month} 2026`).element().getAttribute('data-range')).toBe('middle');
    }
    expect(cell('September 2026').element().hasAttribute('data-range')).toBe(false);
  });

  it('shows the analysed days, cut at the latest day', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    const status = page.getByRole('status').element();
    expect(status.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Analyzed Oct 1 – Dec 17, 2026 to date',
    );
    expect(el.start).toBe('2026-10-01');
    expect(el.end).toBe('2026-12-17');
    expect(el.inProgress).toBe(true);
    expect(el.valueText).toBe('Q4 2026');
  });

  it('disables the periods after max', async () => {
    const el = await mount(`<l-period-picker value="2026-Q1" max="2026-06-15"></l-period-picker>`);
    const july = cell('July 2026').element();
    expect(july.getAttribute('aria-disabled')).toBe('true');
    await click(cell('July 2026'));
    expect(el.value).toBe('2026-Q1');
    expect(cell('June 2026').element().hasAttribute('aria-disabled')).toBe(false);
  });

  it('disables the periods before min', async () => {
    await mount(`<l-period-picker min="2026-04-10" max="2026-12-17"></l-period-picker>`);
    expect(cell('March 2026').element().getAttribute('aria-disabled')).toBe('true');
    expect(cell('April 2026').element().hasAttribute('aria-disabled')).toBe(false);
    expect(button('Previous year').element().getAttribute('aria-disabled')).toBe('true');
  });

  it('disables the future by default', async () => {
    await mount(`<l-period-picker></l-period-picker>`);
    expect(button('Next year').element().getAttribute('aria-disabled')).toBe('true');
  });
});

describe('A completed pick closes the panel', () => {
  it('closes after a pick, focus back on the field', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(cell('November 2026'));
    expect(el.value).toBe('2026-11');
    expect(isOpen()).toBe(false);
    expect(deepActiveElement()).toBe(trigger().element());
  });

  it('closes when the period picked is already the value, without firing change', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    let changes = 0;
    el.addEventListener('change', () => changes++);
    await click(cell('Q4 2026'));
    expect(isOpen()).toBe(false);
    await click(tab('Rolling'));
    await click(button('Last 30 days'));
    await click(button('Last 30 days'));
    expect(isOpen()).toBe(false);
    expect(changes).toBe(1);
  });

  it('stays open while navigating, and for the start of a custom range', async () => {
    await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(button('Previous year'));
    await click(tab('Rolling'));
    await click(tab('Exact dates'));
    await click(cell('Tuesday, December 1, 2026'));
    expect(isOpen()).toBe(true);
    await click(cell('Tuesday, December 15, 2026'));
    expect(isOpen()).toBe(false);
  });

  it('keeps a quarter typed as its own days, and closes', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    await type('From', '2026-10-01');
    await type('To', '2026-12-17');
    await press('{Enter}');
    expect(el.value).toBe('2026-Q4');
    expect(isOpen()).toBe(false);
  });
});

describe('The panel opens on the selection', () => {
  const PICKER = `<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`;

  it('comes back to the selected cell after a look at another year', async () => {
    await mount(PICKER);
    await click(button('Previous year'));
    await press('{Escape}');
    await openPanel();
    expect(focusedName()).toBe('November 2026');
  });

  it('forgets a range left with one end', async () => {
    const el = await mount(PICKER);
    await click(tab('Exact dates'));
    await click(cell('Tuesday, December 1, 2026'));
    await pressOutside();
    expect(el.value).toBe('2026-11');
    await openPanel();
    expect(page.getByRole('tab', { name: 'Calendar', selected: true }).query()).not.toBeNull();
    await click(tab('Exact dates'));
    expect(fieldValue('From')).toBe('');
  });

  it('opens on the year of a max set later', async () => {
    const el = await mount(`<l-period-picker></l-period-picker>`, { open: false });
    el.max = '2024-06-30';
    await settle();
    await openPanel();
    expect(focusedName()).toBe('June 2024');
  });

  it('follows the day when the page stays open past midnight', async () => {
    await mount(`<l-period-picker></l-period-picker>`, { open: false });
    const year = Temporal.Now.plainDateISO().year + 1;
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(
      Temporal.PlainDate.from({ year, month: 1, day: 2 }),
    );
    await openPanel();
    expect(focusedName()).toBe(`January ${year}`);
    expect(cell(`January ${year}`).element().hasAttribute('aria-disabled')).toBe(false);
  });

  it('closes when the picker becomes disabled', async () => {
    const el = await mount(PICKER);
    el.disabled = true;
    await settle();
    expect(isOpen()).toBe(false);
  });
});

describe('Periods past min and max', () => {
  it('cuts a period to the days between them', () => {
    const limits = { min: '2026-04-10', max: '2026-12-17' };
    expect(resolvePeriod('2026-Q2', limits)).toMatchObject({
      start: '2026-04-10',
      end: '2026-06-30',
    });
    expect(resolvePeriod('2026-03-01/2027-01-31', limits)).toMatchObject({
      start: '2026-04-10',
      end: '2026-12-17',
      inProgress: false,
    });
  });

  it('names a range by the days it is cut to', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2027-01-31" max="2026-12-17"></l-period-picker>`,
      { open: false },
    );
    expect(el.valueText).toBe('December 1 – 17, 2026');
  });

  it('keeps the message of setCustomValidity past midnight', async () => {
    // A moment before midnight: the timer set on connection fires at once.
    const now = vi
      .spyOn(Temporal.Now, 'zonedDateTimeISO')
      .mockReturnValue(Temporal.ZonedDateTime.from('2026-12-17T23:59:59.950[UTC]'));
    const el = await mount(`<l-period-picker value="2026-11"></l-period-picker>`, { open: false });
    el.setCustomValidity('No data for this period');
    const calls = now.mock.calls.length;
    await expect.poll(() => now.mock.calls.length).toBeGreaterThan(calls);
    expect(el.validationMessage).toBe('No data for this period');
  });

  it('leaves whole a period with no day between them', () => {
    expect(resolvePeriod('2026-Q1', { min: '2026-04-10', max: '2026-12-17' })).toMatchObject({
      start: '2026-01-01',
      end: '2026-03-31',
    });
  });

  it('reads a duration too long for a calendar as malformed', () => {
    expect(resolvePeriod('P999999999D')).toBeNull();
  });

  it('makes the picker invalid with a period out of reach, saying the limit', async () => {
    const el = await mount(
      `<l-period-picker value="2030-Q1" min="2026-04-10" max="2026-12-17"></l-period-picker>`,
      { open: false },
    );
    expect(el.validity.rangeOverflow).toBe(true);
    expect(el.validationMessage).toBe('Choose Dec 17, 2026 or earlier');
    el.value = '2026-Q1';
    await settle();
    expect(el.validity.rangeUnderflow).toBe(true);
    el.value = '2026-Q2';
    await settle();
    expect(el.checkValidity()).toBe(true);
  });
});

describe('The field names the period', () => {
  it('shows the name of the value, and “to date” while it is in progress', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`, {
      open: false,
    });
    expect(trigger().element().textContent?.replace(/\s+/g, ' ').trim()).toBe('Q4 2026 to date');
    el.value = '2026-Q3';
    await settle();
    expect(trigger().element().textContent?.replace(/\s+/g, ' ').trim()).toBe('Q3 2026');
  });

  it('shows the placeholder without a value', async () => {
    await mount(`<l-period-picker max="2026-12-17"></l-period-picker>`, { open: false });
    expect(trigger().element().textContent?.trim()).toBe('Choose a period');
  });

  it('names the period with valueFormatter, in the field and in valueText', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`, {
      open: false,
    });
    el.valueFormatter = ({ text, start, end, inProgress, lang }) =>
      `${text} (${start} → ${end}${inProgress ? ', running' : ''}, ${lang})`;
    await settle();
    const name = 'Q4 2026 (2026-10-01 → 2026-12-17, running, en)';
    expect(el.valueText).toBe(name);
    expect(trigger().element().textContent).toContain(name);
  });

  it('opens with ArrowDown, focus on the selected cell', async () => {
    await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`, {
      open: false,
    });
    await userEvent.tab();
    await press('{ArrowDown}');
    expect(isOpen()).toBe(true);
    expect(focusedName()).toBe('November 2026');
  });

  it('closes with Escape, focus back on the field', async () => {
    await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
    await press('{Escape}');
    expect(isOpen()).toBe(false);
    expect(deepActiveElement()).toBe(trigger().element());
  });

  it('applies typed dates once Tab leaves the panel, focus going on', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-10" max="2026-12-17"></l-period-picker><button>After</button>`,
    );
    await type('From', '2026-12-05');
    const after = host.querySelector('button')!;
    for (let i = 0; i < 20 && deepActiveElement() !== after; i++) {
      // oxlint-disable-next-line no-await-in-loop -- each Tab moves from where the last one left focus.
      await userEvent.tab();
    }
    await settle();
    expect(deepActiveElement()).toBe(after);
    expect(isOpen()).toBe(false);
    expect(el.value).toBe('2026-12-05/2026-12-10');
  });

  it('closes once Tab leaves the panel', async () => {
    host = document.createElement('div');
    host.innerHTML = `<l-period-picker value="P30D" max="2026-12-17"></l-period-picker><button>After</button>`;
    document.body.append(host);
    await customElements.whenDefined('l-period-picker');
    await settle();
    await openPanel();
    // Focus starts on the pressed duration, the panel's last control.
    expect(focusedName()).toMatch(/^Last 30 days/);
    await press('{Tab}{Tab}{Tab}');
    expect(isOpen()).toBe(false);
  });

  it('does not open while disabled', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" disabled></l-period-picker>`, {
      open: false,
    });
    el.show();
    await settle();
    expect(isOpen()).toBe(false);
    expect(trigger().element()).toHaveProperty('disabled', true);
  });
});

describe('A form submits the period', () => {
  async function mountForm(field: string) {
    host = document.createElement('div');
    host.innerHTML = `<form>${field}</form>`;
    document.body.append(host);
    await customElements.whenDefined('l-period-picker');
    await settle();
    return host.querySelector('form')!;
  }

  it('submits the value under its name', async () => {
    const form = await mountForm(
      `<l-period-picker name="period" value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    expect(new FormData(form).get('period')).toBe('2026-Q4');
    await openPanel();
    await click(cell('November 2026'));
    expect(new FormData(form).get('period')).toBe('2026-11');
  });

  it('holds the new value when change fires', async () => {
    const form = await mountForm(
      `<l-period-picker name="period" required max="2026-12-17"></l-period-picker>`,
    );
    const seen: unknown[] = [];
    form.addEventListener('change', () =>
      seen.push(new FormData(form).get('period'), form.checkValidity()),
    );
    await click(cell('October 2026'));
    expect(seen).toEqual(['2026-10', true]);
  });

  it('drops the error when the form is reset', async () => {
    const form = await mountForm(
      `<l-period-picker name="period" required max="2026-12-17"></l-period-picker>`,
    );
    form.checkValidity();
    await settle();
    expect(trigger().element().getAttribute('aria-invalid')).toBe('true');
    form.reset();
    await settle();
    expect(trigger().element().hasAttribute('aria-invalid')).toBe(false);
  });

  it('refuses an empty required value, until a period is picked', async () => {
    const form = await mountForm(
      `<l-period-picker name="period" required max="2026-12-17"></l-period-picker>`,
    );
    expect(form.checkValidity()).toBe(false);
    expect(picker().validity.valueMissing).toBe(true);
    await settle();
    expect(trigger().element().getAttribute('aria-invalid')).toBe('true');
    await openPanel();
    await click(cell('November 2026'));
    expect(form.checkValidity()).toBe(true);
  });

  it('goes back to its first value when the form is reset', async () => {
    const form = await mountForm(
      `<l-period-picker name="period" value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    await openPanel();
    await click(cell('November 2026'));
    form.reset();
    await settle();
    expect(picker().value).toBe('2026-Q4');
    expect(new FormData(form).get('period')).toBe('2026-Q4');
  });

  it('takes its name from its label', async () => {
    await mountForm(
      `<label for="p">Period compared</label><l-period-picker id="p" value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    await new Promise((r) => setTimeout(r, 0));
    await settle();
    expect(page.getByRole('combobox', { name: 'Period compared' }).query()).not.toBeNull();
  });
});

describe('Navigating never changes the value', () => {
  it('pages through years, the analysed days staying in view', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(button('Previous year'));
    await click(button('Previous year'));
    expect(page.getByRole('grid', { name: '2024' }).query()).not.toBeNull();
    expect(el.value).toBe('2026-Q4');
    expect(page.getByRole('status').element().textContent).toContain('Oct 1');
  });

  it('zooms out to the list of years and back into one', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(button('2026, choose a year'));
    expect(page.getByRole('grid', { name: 'Choose a year' }).query()).not.toBeNull();
    await click(cell('2020'));
    expect(page.getByRole('grid', { name: '2020' }).query()).not.toBeNull();
    expect(el.value).toBe('2026-Q4');
  });

  it('covers the summary with the list while it is open', async () => {
    await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(button('2026, choose a year'));
    expect(page.getByRole('grid', { name: 'Choose a year' }).query()).not.toBeNull();
    expect(page.getByRole('status').query()).toBeNull();
    await click(button('2026, choose a year'));
    expect(page.getByRole('status').query()).not.toBeNull();
  });

  it('lists every year from min to the latest one, in one list', async () => {
    await mount(
      `<l-period-picker value="2026-Q4" min="2019-03-01" max="2026-12-17"></l-period-picker>`,
    );
    await click(button('2026, choose a year'));
    const names = page
      .getByRole('grid', { name: 'Choose a year' })
      .getByRole('gridcell')
      .elements()
      .map((c: Element) => c.textContent?.trim().slice(0, 4));
    expect(names).toEqual(['2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026']);
  });

  it('reaches a century back when no min bounds the list', async () => {
    await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(button('2026, choose a year'));
    const years = page.getByRole('grid', { name: 'Choose a year' }).getByRole('gridcell');
    expect(years.elements()).toHaveLength(101);
    expect(cell('1926').query()).not.toBeNull();
  });

  it('closes the list with the year button, on the year it showed', async () => {
    await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(button('Previous year'));
    await click(button('2025, choose a year'));
    expect(button('2025, choose a year').element().getAttribute('aria-expanded')).toBe('true');
    await click(button('2025, choose a year'));
    expect(page.getByRole('grid', { name: '2025' }).query()).not.toBeNull();
    expect(button('2025, choose a year').element().getAttribute('aria-expanded')).toBe('false');
  });

  it('follows a value set by script, without firing change', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    let fired = false;
    el.addEventListener('change', () => (fired = true));
    el.value = '2023-05';
    await settle();
    expect(page.getByRole('grid', { name: '2023' }).query()).not.toBeNull();
    expect(cell('May 2023').element().getAttribute('aria-selected')).toBe('true');
    expect(fired).toBe(false);
  });
});

describe('Picking a rolling period', () => {
  it('selects a duration counted back from the latest day', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(tab('Rolling'));
    const changed = waitForEvent(el, 'change');
    await click(button('Last 30 days'));
    const event = (await changed) as PeriodChangeEvent;
    expect(el.value).toBe('P30D');
    expect([event.start, event.end]).toEqual(['2026-11-18', '2026-12-17']);
    expect(button('Last 30 days').element().getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the days each duration covers', async () => {
    await mount(`<l-period-picker value="P90D" max="2026-12-17"></l-period-picker>`);
    const days = (name: string) => button(name).element().textContent?.replace(/\s+/g, ' ');
    expect(days('Last 30 days')).toContain('Nov 18 – Dec 17, 2026');
    expect(days('Last 12 months')).toContain('Dec 18, 2025 – Dec 17, 2026');
  });

  it('opens on the Rolling tab for a rolling value', async () => {
    await mount(`<l-period-picker value="P90D" max="2026-12-17"></l-period-picker>`);
    expect(page.getByRole('tab', { name: 'Rolling', selected: true }).query()).not.toBeNull();
    expect(page.getByRole('tabpanel', { name: 'Rolling' }).query()).not.toBeNull();
  });

  it('presses the duration of a value in lower case, and keeps it when picked again', async () => {
    const el = await mount(`<l-period-picker value="p30d" max="2026-12-17"></l-period-picker>`);
    expect(button('Last 30 days').element().getAttribute('aria-pressed')).toBe('true');
    let fired = 0;
    el.addEventListener('change', () => fired++);
    await click(button('Last 30 days'));
    expect(fired).toBe(0);
  });

  it('offers the durations listed in presets', async () => {
    await mount(`<l-period-picker presets="P7D P6M" max="2026-12-17"></l-period-picker>`);
    await click(tab('Rolling'));
    expect(button('Last 7 days').query()).not.toBeNull();
    expect(button('Last 6 months').query()).not.toBeNull();
    expect(button('Last 30 days').query()).toBeNull();
  });
});

describe('Picking exact dates', () => {
  it('opens a custom range on its month', async () => {
    await mount(
      `<l-period-picker value="2026-11-03/2026-11-20" max="2026-12-17"></l-period-picker>`,
    );
    expect(page.getByRole('grid', { name: 'November 2026' }).query()).not.toBeNull();
    expect(page.getByRole('tab', { name: 'Exact dates', selected: true }).query()).not.toBeNull();
  });

  it('opens empty for a value that is not a custom range, asking for the start', async () => {
    await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    expect(fieldValue('From')).toBe('');
    expect(fieldValue('To')).toBe('');
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(0);
    expect(hint()).toBe('Choose the start date');
  });

  it('opens on a custom range, in its fields and its calendar', async () => {
    await mount(
      `<l-period-picker value="2026-12-01/2026-12-05" max="2026-12-17"></l-period-picker>`,
    );
    expect(fieldValue('From')).toBe('2026-12-01');
    expect(fieldValue('To')).toBe('2026-12-05');
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(5);
  });

  it('sets the start, then the end, the value changing once both are set', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    let fired = 0;
    el.addEventListener('change', () => fired++);

    await click(cell('Tuesday, December 1, 2026'));
    expect(fieldValue('From')).toBe('2026-12-01');
    expect(hint()).toBe('Choose the end date');
    expect(el.value).toBe('2026-Q4');
    expect(fired).toBe(0);

    await click(cell('Tuesday, December 15, 2026'));
    expect(fieldValue('To')).toBe('2026-12-15');
    expect(el.value).toBe('2026-12-01/2026-12-15');
    expect(fired).toBe(1);
  });

  it('highlights the field of the end the next click sets', async () => {
    await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    expect(active()).toBe('From');
    await click(cell('Tuesday, December 1, 2026'));
    expect(active()).toBe('To');
  });

  it('sets only the end after a click in the To field', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-05" max="2026-12-17"></l-period-picker>`,
    );
    await click(field('To'));
    expect(hint()).toBe('Choose the end date');
    await click(cell('Tuesday, December 15, 2026'));
    expect(el.value).toBe('2026-12-01/2026-12-15');
  });

  it('starts again from a day before the start, waiting for the end', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-07/2026-12-11" max="2026-12-17"></l-period-picker>`,
    );
    await click(field('To'));
    await click(cell('Wednesday, December 2, 2026'));
    expect(fieldValue('From')).toBe('2026-12-02');
    expect(fieldValue('To')).toBe('');
    expect(el.value).toBe('2026-12-07/2026-12-11');
    expect(hint()).toBe('Choose the end date');
  });

  it('types a distant start, applied once the panel is left', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-17" max="2026-12-17"></l-period-picker>`,
    );
    let fired = 0;
    el.addEventListener('change', () => fired++);

    await type('From', '2023-03-01');
    // The calendar shows the typed month; the value waits.
    expect(page.getByRole('grid', { name: 'March 2023' }).query()).not.toBeNull();
    await click(field('To'));
    expect(el.value).toBe('2026-12-01/2026-12-17');
    expect(fired).toBe(0);

    // Elsewhere in the panel, the range goes on.
    await click(page.getByRole('status'));
    expect(isOpen()).toBe(true);
    expect(fired).toBe(0);

    await pressOutside();
    expect(el.value).toBe('2023-03-01/2026-12-17');
    expect(fired).toBe(1);
    expect(isOpen()).toBe(false);
  });

  it('applies the fields with Enter, in order', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-17" max="2026-12-17"></l-period-picker>`,
    );
    await type('From', '2026-12-10');
    await type('To', '2024-06-30');
    await press('{Enter}');
    expect(el.value).toBe('2024-06-30/2026-12-10');
    expect(fieldValue('From')).toBe('2024-06-30');
    expect(fieldValue('To')).toBe('2026-12-10');
  });

  it('refuses a date after max and says the limit, the panel staying open (WCAG 3.3.1 / RGAA 11.10)', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-10" max="2026-12-17"></l-period-picker>`,
    );
    await type('To', '2027-01-05');
    await press('{Enter}');
    expect(el.value).toBe('2026-12-01/2026-12-10');
    expect(isOpen()).toBe(true);
    expect(field('To').element().getAttribute('aria-invalid')).toBe('true');
    expect(page.getByRole('alert').element().textContent?.trim()).toBe(
      'Choose Dec 17, 2026 or earlier',
    );
    await type('To', '2026-12-15');
    expect(field('To').element().hasAttribute('aria-invalid')).toBe(false);
    await press('{Enter}');
    expect(el.value).toBe('2026-12-01/2026-12-15');
  });

  it('waits for the end after a new start, the value’s own end staying in view', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-10" max="2026-12-17"></l-period-picker>`,
    );
    await click(cell('Thursday, December 3, 2026'));
    expect(isOpen()).toBe(true);
    expect(el.value).toBe('2026-12-01/2026-12-10');
    expect(fieldValue('To')).toBe('2026-12-10');
    expect(hint()).toBe('Choose the end date');
    await click(cell('Tuesday, December 15, 2026'));
    expect(el.value).toBe('2026-12-03/2026-12-15');
    expect(isOpen()).toBe(false);
  });

  it('ends a typed start with a click in the calendar', async () => {
    const el = await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    await type('From', '2026-12-01');
    await click(cell('Tuesday, December 15, 2026'));
    expect(el.value).toBe('2026-12-01/2026-12-15');
  });

  it('starts a typed end with a click in the calendar', async () => {
    const el = await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    await type('To', '2026-12-15');
    await click(cell('Tuesday, December 1, 2026'));
    expect(el.value).toBe('2026-12-01/2026-12-15');
  });

  it('keeps the other typed date when one is refused, for a click to correct', async () => {
    const el = await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    await type('From', '2026-12-01');
    await type('To', '2027-01-05');
    await click(page.getByRole('status'));
    expect(fieldValue('From')).toBe('2026-12-01');
    expect(fieldValue('To')).toBe('2027-01-05');
    await click(cell('Tuesday, December 15, 2026'));
    expect(el.value).toBe('2026-12-01/2026-12-15');
  });

  it('applies typed dates on a click on the field, which closes the panel', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-10" max="2026-12-17"></l-period-picker>`,
    );
    await type('From', '2026-12-05');
    await click(trigger());
    await settle();
    expect(el.value).toBe('2026-12-05/2026-12-10');
    expect(isOpen()).toBe(false);
  });

  it('completes the range with a start picked after its end', async () => {
    const el = await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    await click(field('To'));
    await click(cell('Tuesday, December 15, 2026'));
    expect(hint()).toBe('Choose the start date');
    await click(cell('Tuesday, December 1, 2026'));
    expect(el.value).toBe('2026-12-01/2026-12-15');
  });

  it('goes to the field still empty with Enter', async () => {
    await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    await type('From', '2026-12-01');
    await press('{Enter}');
    expect(isOpen()).toBe(true);
    expect(deepActiveElement()).toBe(field('To').element());
  });

  it('keeps the panel open for another tab after a typed date', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-10" max="2026-12-17"></l-period-picker>`,
    );
    await type('From', '2026-11-05');
    await click(tab('Calendar'));
    expect(isOpen()).toBe(true);
    expect(el.value).toBe('2026-12-01/2026-12-10');
  });

  it('keeps the typing to itself: no input event reaches the page', async () => {
    await mount(
      `<l-period-picker value="2026-12-01/2026-12-10" max="2026-12-17"></l-period-picker>`,
    );
    let heard = 0;
    host.addEventListener('input', () => heard++);
    await type('From', '2026-11-05');
    expect(heard).toBe(0);
  });

  it('leaves a quarter a quarter when its fields are only visited', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    let fired = 0;
    el.addEventListener('change', () => fired++);
    await click(field('From'));
    await click(field('To'));
    await click(page.getByRole('status'));
    expect(el.value).toBe('2026-Q4');
    expect(fired).toBe(0);
  });

  it('stays open when the calendar turns its month from a field', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-17" max="2026-12-17"></l-period-picker>`,
    );
    await click(field('From'));
    await click(button('Previous month'));
    expect(isOpen()).toBe(true);
    expect(page.getByRole('grid', { name: 'November 2026' }).query()).not.toBeNull();
    await click(button('2026, choose a year'));
    expect(isOpen()).toBe(true);
    expect(el.value).toBe('2026-12-01/2026-12-17');
  });

  it('keeps a typed date waiting while the calendar turns, for a click to end it', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-17" max="2026-12-17"></l-period-picker>`,
    );
    await type('To', '2026-12-10');
    await click(button('Previous month'));
    expect(isOpen()).toBe(true);
    expect(el.value).toBe('2026-12-01/2026-12-17');
    expect(fieldValue('To')).toBe('2026-12-10');
    // The calendar now draws the typed end; a day there still sets the active end.
    await click(button('Next month'));
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(10);
  });

  it('reaches the calendar with Tab after a typed date, the panel staying open (WCAG 3.2.2)', async () => {
    const el = await mount(
      `<l-period-picker value="2026-12-01/2026-12-17" max="2026-12-17"></l-period-picker>`,
    );
    await type('To', '2026-12-10');
    // Tab first walks the day, month and year of the date field.
    const to = field('To').element();
    for (let i = 0; i < 4 && deepActiveElement() === to; i++) {
      // oxlint-disable-next-line no-await-in-loop -- each Tab moves from where the last one left focus.
      await userEvent.tab();
    }
    await settle();
    expect(deepActiveElement()).not.toBe(to);
    expect(isOpen()).toBe(true);
    expect(el.value).toBe('2026-12-01/2026-12-17');
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(10);
  });

  it.skipIf(server.browser !== 'chromium')(
    'stays open when a finger taps the calendar after a typed date',
    async () => {
      const el = await mount(
        `<l-period-picker value="2026-12-01/2026-12-17" max="2026-12-17"></l-period-picker>`,
      );
      await type('To', '2026-12-10');
      await tap(button('Previous month').element());
      expect(page.getByRole('grid', { name: 'November 2026' }).query()).not.toBeNull();
      expect(isOpen()).toBe(true);
      expect(el.value).toBe('2026-12-01/2026-12-17');
    },
  );

  it('does not pick a day after max', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    await click(tab('Exact dates'));
    const day = cell('Friday, December 18, 2026');
    expect(day.element().getAttribute('aria-disabled')).toBe('true');
    await click(day);
    await click(day);
    expect(el.value).toBe('2026-Q4');
  });
});

describe('A dashboard compares the period', () => {
  it('gives the previous year and the previous period of equal duration', async () => {
    const el = await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
    expect(el.comparisonPeriod('previous-year')).toMatchObject({
      start: '2025-10-01',
      end: '2025-12-17',
    });
    expect(el.comparisonPeriod('previous-period')).toMatchObject({
      start: '2026-07-01',
      end: '2026-09-16',
    });
  });

  it('compares a quarter cut by min from the same day of the one before', async () => {
    const el = await mount(
      `<l-period-picker value="2026-Q4" min="2026-10-10" max="2026-12-17"></l-period-picker>`,
      { open: false },
    );
    expect(el.comparisonPeriod('previous-period')).toMatchObject({
      start: '2026-07-10',
      end: '2026-09-16',
    });
  });

  it('gives the days just before a rolling period', async () => {
    const el = await mount(`<l-period-picker value="P30D" max="2026-12-17"></l-period-picker>`, {
      open: false,
    });
    expect(el.comparisonPeriod('previous-period')).toMatchObject({
      start: '2026-10-19',
      end: '2026-11-17',
    });
  });

  it('gives nothing without a value', async () => {
    const el = await mount(`<l-period-picker max="2026-12-17"></l-period-picker>`, { open: false });
    expect(el.comparisonPeriod('previous-year')).toBeNull();
  });
});

describe('Localization', () => {
  it('speaks the page’s language', async () => {
    await mount(
      `<div lang="fr"><l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker></div>`,
    );
    expect(cell('T4 2026').query()).not.toBeNull();
    expect(cell('Octobre 2026').query()).not.toBeNull();
    expect(cell('Année 2026').query()).not.toBeNull();
    for (const name of ['Calendrier', 'Glissant', 'Sur mesure']) {
      expect(tab(name).query()).not.toBeNull();
    }
    await click(tab('Glissant'));
    expect(button('30 derniers jours').query()).not.toBeNull();
  });

  it('speaks Korean', async () => {
    await mount(
      `<div lang="ko"><l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker></div>`,
    );
    expect(cell('2026년 4분기').query()).not.toBeNull();
    expect(cell('2026년 하반기').query()).not.toBeNull();
    // Each name holds the text the cell shows (WCAG 2.5.3).
    for (const el of page.getByRole('gridcell').elements()) {
      const [shown, name] = [...el.children].map((part) => part.textContent ?? '');
      expect(name).toContain(shown);
    }
  });

  it('keeps a regional translation in the calendar of the exact dates', async () => {
    registerTranslation({ ...en, $code: 'fa-IR', $dir: 'rtl', previousMonth: 'ماه قبل' });
    await mount(
      `<div lang="fa-IR"><l-period-picker value="2026-12-01/2026-12-05" max="2026-12-17"></l-period-picker></div>`,
    );
    expect(button('ماه قبل').query()).not.toBeNull();
  });

  it('names Gregorian months in a language with another calendar', async () => {
    await mount(
      `<div lang="th"><l-period-picker value="2026-12-01/2026-12-05" max="2026-12-17"></l-period-picker></div>`,
    );
    expect(trigger().element().textContent).toContain('2026');
    expect(trigger().element().textContent).not.toContain('2569');
    const grid = page.getByRole('grid').element();
    expect(grid.getAttribute('aria-label')).toContain('2026');
  });

  it('passes its language to the calendar of the exact dates', async () => {
    // The calendar sits in the picker's shadow root, where `lang` on a parent
    // of the picker does not reach it.
    await mount(
      `<div lang="fr"><l-period-picker value="2026-11-03/2026-11-20" max="2026-12-17"></l-period-picker></div>`,
    );
    expect(page.getByRole('grid', { name: 'Novembre 2026' }).query()).not.toBeNull();
    expect(button('Mois précédent').query()).not.toBeNull();
    expect(fieldValue('Du')).toBe('2026-11-03');
    expect(fieldValue('Au')).toBe('2026-11-20');
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    describe('Without `label`, a <label> names the field and its panel', () => {
      const PICKER = `value="2026-Q4" max="2026-12-17"`;
      const named = (name: string) => page.getByRole('combobox', { name, exact: true });

      it('takes its name from the label of its l-form-field (WCAG 4.1.2 / RGAA 11.1)', async () => {
        await mount(
          `<l-form-field><label>Period compared</label><l-period-picker ${PICKER}></l-period-picker></l-form-field>`,
          { open: false },
        );
        await waitUntil(() => named('Period compared').query() !== null);
        expect(named('Period compared').elements()).toHaveLength(1);
      });

      it('leaves its own content out of the name of a label wrapping it', async () => {
        await mount(
          `<label>Period compared <l-period-picker ${PICKER}><span slot="icon" aria-hidden="true">📅</span></l-period-picker></label>`,
          { open: false },
        );
        expect(named('Period compared').elements()).toHaveLength(1);
      });

      it('follows a label added later, then its text as it changes', async () => {
        await mount(`<l-period-picker id="p" ${PICKER}></l-period-picker>`, { open: false });
        expect(named('Period').elements()).toHaveLength(1);
        const label = document.createElement('label');
        label.htmlFor = 'p';
        label.textContent = 'Period compared';
        host.prepend(label);
        await waitUntil(() => named('Period compared').query() !== null);
        expect(named('Period compared').elements()).toHaveLength(1);
        label.textContent = 'Reference period';
        await waitUntil(() => named('Reference period').query() !== null);
        expect(named('Reference period').elements()).toHaveLength(1);
        await openPanel();
        expect(page.getByRole('dialog', { name: 'Reference period' }).elements()).toHaveLength(1);
      });

      it('takes the name of the label it is moved under', async () => {
        await mount(
          `<label>Period compared <l-period-picker ${PICKER}></l-period-picker></label><label>Reference period</label>`,
          { open: false },
        );
        expect(named('Period compared').elements()).toHaveLength(1);
        host.querySelectorAll('label')[1].append(picker());
        await waitUntil(() => named('Reference period').query() !== null);
        expect(named('Reference period').elements()).toHaveLength(1);
      });

      it('keeps `label` over a <label> element', async () => {
        await mount(
          `<label for="p">Reference period</label><l-period-picker id="p" label="Period compared" ${PICKER}></l-period-picker>`,
          { open: false },
        );
        expect(named('Period compared').elements()).toHaveLength(1);
      });
    });

    it('names each grid after its title (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
      expect(page.getByRole('grid', { name: '2026' }).query()).not.toBeNull();
      expect(page.getByRole('gridcell').elements()).toHaveLength(19);
    });

    it('marks the selected cell, and only it, as selected (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
      expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(1);
      expect(
        page.getByRole('gridcell', { name: 'Q4 2026', selected: true }).query(),
      ).not.toBeNull();
    });

    it('marks every day of a range as selected (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-period-picker value="2026-12-01/2026-12-03" max="2026-12-17"></l-period-picker>`,
      );
      expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(3);
    });

    it('marks the current month with aria-current', async () => {
      await mount(`<l-period-picker></l-period-picker>`);
      const now = Temporal.Now.plainDateISO().toLocaleString('en', {
        month: 'long',
        year: 'numeric',
      });
      expect(cell(now).element().getAttribute('aria-current')).toBe('date');
    });

    it('marks the current year with aria-current', async () => {
      await mount(`<l-period-picker value="P30D"></l-period-picker>`);
      await click(tab('Calendar'));
      const year = String(new Date().getFullYear());
      await click(button(`${year}, choose a year`));
      expect(cell(year).element().getAttribute('aria-current')).toBe('date');
    });

    it('labels the tab list and each panel after its tab (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
      expect(page.getByRole('tablist', { name: 'Period type' }).query()).not.toBeNull();
      expect(page.getByRole('tab', { name: 'Calendar', selected: true }).query()).not.toBeNull();
      expect(page.getByRole('tabpanel', { name: 'Calendar' }).query()).not.toBeNull();
    });

    it('presses the duration of the rolling value (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-period-picker value="P90D" max="2026-12-17"></l-period-picker>`);
      expect(
        page.getByRole('button', { name: 'Last 90 days', pressed: true }).query(),
      ).not.toBeNull();
      expect(
        page.getByRole('button', { name: 'Last 30 days', pressed: false }).query(),
      ).not.toBeNull();
    });
  });

  describe('Keyboard interaction (APG grid and tabs)', () => {
    /** Focus the selected cell the way a person would: Tab from the tabs, past the header. */
    async function focusGrid(html: string) {
      const el = await mount(html);
      await click(tab('Calendar'));
      // Past the two arrows and the year button.
      await press('{Tab}{Tab}{Tab}{Tab}');
      return el;
    }

    it('moves between the tabs with the arrow keys, Home and End, showing each (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
      await click(tab('Calendar'));
      await press('{ArrowRight}');
      expect(focusedName()).toBe('Rolling');
      expect(page.getByRole('tabpanel', { name: 'Rolling' }).query()).not.toBeNull();
      await press('{End}');
      expect(focusedName()).toBe('Exact dates');
      expect(page.getByRole('tabpanel', { name: 'Exact dates' }).query()).not.toBeNull();
      await press('{ArrowRight}');
      expect(focusedName()).toBe('Calendar');
      await press('{ArrowLeft}{Home}');
      expect(focusedName()).toBe('Calendar');
    });

    it('moves between cells with the arrow keys (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await focusGrid(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
      expect(focusedName()).toBe('November 2026');
      await press('{ArrowRight}');
      expect(focusedName()).toBe('December 2026');
      await press('{ArrowUp}');
      expect(focusedName()).toBe('September 2026');
      await press('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
      expect(focusedName()).toBe('Q3 2026');
      await press('{ArrowLeft}');
      expect(focusedName()).toBe('H2 2026');
      await press('{ArrowUp}');
      expect(focusedName()).toBe('H1 2026');
      await press('{ArrowLeft}');
      expect(focusedName()).toBe('Year 2026');
      await press('{ArrowDown}');
      expect(focusedName()).toBe('Year 2026');
    });

    it('jumps to the ends of a row with Home and End (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await focusGrid(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
      await press('{Home}');
      expect(focusedName()).toBe('Year 2026');
      await press('{End}');
      expect(focusedName()).toBe('December 2026');
    });

    it('turns the year with PageUp and PageDown, keeping the value (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await focusGrid(
        `<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`,
      );
      await press('{PageUp}');
      expect(page.getByRole('grid', { name: '2025' }).query()).not.toBeNull();
      expect(focusedName()).toBe('November 2025');
      await press('{PageDown}');
      expect(page.getByRole('grid', { name: '2026' }).query()).not.toBeNull();
      expect(el.value).toBe('2026-11');
    });

    it('moves through the year list by row, by twelve years and to its ends (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(
        `<l-period-picker value="2026-Q4" min="1990-01-01" max="2026-12-17"></l-period-picker>`,
      );
      await click(button('2026, choose a year'));
      expect(focusedName()).toBe('2026');
      await press('{ArrowUp}');
      expect(focusedName()).toBe('2022');
      await press('{PageUp}');
      expect(focusedName()).toBe('2010');
      await press('{Control>}{Home}{/Control}');
      expect(focusedName()).toBe('1990');
      await press('{PageUp}');
      expect(focusedName()).toBe('1990');
      await press('{Control>}{End}{/Control}');
      expect(focusedName()).toBe('2026');
    });

    it('selects the focused cell with Enter or Space (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await focusGrid(
        `<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`,
      );
      await press('{ArrowLeft}');
      await press('{Enter}');
      expect(el.value).toBe('2026-10');
      // The pick closed the panel; ArrowDown on the field opens it again.
      await press('{ArrowDown}');
      await press('{ArrowLeft}');
      await press(' ');
      expect(el.value).toBe('2026-Q4');
    });

    it('leaves the browser its own shortcuts, such as Alt+ArrowLeft', async () => {
      await focusGrid(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
      await press('{Alt>}{ArrowUp}{/Alt}');
      expect(focusedName()).toBe('November 2026');
    });

    it('goes back from the years with Escape, then closes', async () => {
      await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
      await click(button('2026, choose a year'));
      await press('{Escape}');
      expect(isOpen()).toBe(true);
      expect(focusedName()).toBe('November 2026');
      await press('{Escape}');
      expect(isOpen()).toBe(false);
    });

    it('puts the dates back with Escape instead of applying what is typed', async () => {
      const el = await mount(
        `<l-period-picker value="2026-12-01/2026-12-10" max="2026-12-17"></l-period-picker>`,
      );
      let fired = 0;
      el.addEventListener('change', () => fired++);
      await type('From', '2026-11-05');
      await press('{Escape}');
      expect(isOpen()).toBe(true);
      expect(fieldValue('From')).toBe('2026-12-01');
      await press('{Escape}');
      expect(isOpen()).toBe(false);
      expect(el.value).toBe('2026-12-01/2026-12-10');
      expect(fired).toBe(0);
    });

    it('leaves the dialog around it open with Escape', async () => {
      await mount(
        `<l-dialog title="Report" open><l-period-picker value="2026-11" max="2026-12-17"></l-period-picker></l-dialog>`,
      );
      await press('{Escape}');
      expect(isOpen()).toBe(false);
      expect(page.getByRole('dialog', { name: 'Report' }).query()).not.toBeNull();
    });

    it('drops a range with one end set with Escape, without closing the panel', async () => {
      await mount(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`);
      await click(tab('Exact dates'));
      await click(cell('Tuesday, December 1, 2026'));

      await press('{Escape}');
      expect(isOpen()).toBe(true);
      // The start was dropped: the next click sets a start again.
      expect(fieldValue('From')).toBe('');
      await click(cell('Thursday, December 3, 2026'));
      expect(picker().value).toBe('2026-Q4');
      expect(fieldValue('From')).toBe('2026-12-03');
    });
  });

  describe('Focus management', () => {
    it('goes from the tabs to the header, then to the grid’s one stop on the selected cell (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
      await click(tab('Calendar'));
      await press('{Tab}');
      expect(focusedName()).toBe('Previous year');
      await press('{Tab}');
      expect(focusedName()).toBe('2026, choose a year');
      await press('{Tab}');
      expect(focusedName()).toBe('Next year');
      await press('{Tab}');
      expect(focusedName()).toBe('November 2026');
    });

    it('keeps focus on an arrow that reaches the last or the first year (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(
        `<l-period-picker value="2025-11" min="2025-01-01" max="2026-12-17"></l-period-picker>`,
      );
      await click(tab('Calendar'));
      await press('{Tab}');
      await press('{Tab}');
      await press('{Tab}');
      expect(focusedName()).toBe('Next year');
      await press('{Enter}');
      expect(button('2026, choose a year').query()).not.toBeNull();
      expect(button('Next year').element().getAttribute('aria-disabled')).toBe('true');
      expect(focusedName()).toBe('Next year');
      // Pressed again at the limit, it does nothing.
      await press('{Enter}');
      expect(button('2026, choose a year').query()).not.toBeNull();

      await press('{Shift>}{Tab}{/Shift}');
      await press('{Shift>}{Tab}{/Shift}');
      expect(focusedName()).toBe('Previous year');
      await press('{Enter}');
      expect(button('2025, choose a year').query()).not.toBeNull();
      expect(button('Previous year').element().getAttribute('aria-disabled')).toBe('true');
      expect(focusedName()).toBe('Previous year');
    });

    it('moves focus into the years grid when zooming out (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<l-period-picker value="2026-11" max="2026-12-17"></l-period-picker>`);
      await click(button('2026, choose a year'));
      expect(focusedName()).toBe('2026');
      await press('{ArrowLeft}');
      await press('{Enter}');
      expect(page.getByRole('grid', { name: '2025' }).query()).not.toBeNull();
      expect(focusedName()).toMatch(/2025$/);
    });
  });
});
