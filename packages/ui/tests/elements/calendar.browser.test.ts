import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/calendar/index.js';
import '../../src/translations/fr.js';
import type { Calendar } from '../../src/elements/calendar/calendar.js';
import {
  CalendarChangeEvent,
  CalendarMonthChangeEvent,
  CalendarPendingChangeEvent,
  CalendarSelectEvent,
} from '../../src/elements/calendar/calendar.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';
import { tabInto, userEvent } from './support/user-event.js';

// Drive l-calendar the way a person would — clicking days, the header buttons
// and the title, pressing the keys of the APG date grid — and assert what a
// user or their screen reader observes: the value, the events, the month in
// view, roles, names, states and focus. Every page is rendered in British
// English (`lang="en-GB"`), so weeks start on Monday and names are stable.

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  vi.restoreAllMocks();
});

async function mount(html: string, lang = 'en-GB'): Promise<Calendar> {
  host = document.createElement('div');
  host.lang = lang;
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-calendar');
  await settle();
  return el();
}

async function settle() {
  await el()?.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector<Calendar>('l-calendar')!;

/**
 * Day names come from `Intl` and differ between ICU versions: "Thursday, 17
 * December 2026" on most, "Thursday 17 December 2026" on others (Linux WebKit).
 * Tests write the first form; these helpers accept both.
 */
const canon = (name: string | null | undefined) => name?.replace(/^(\p{L}+) (?=\d{1,2} )/u, '$1, ');

const day = (name: string, opts?: { selected?: boolean; disabled?: boolean }) =>
  page.getByRole('gridcell', { name: new RegExp(`^${name.replace(', ', ',? ')}$`), ...opts });

const button = (name: string | RegExp) => page.getByRole('button', { name });

/** The name of the grid on screen: "December 2026" over the days, "2026" over the months. */
const heading = () =>
  el().shadowRoot!.querySelector('[role="grid"]')!.getAttribute('aria-label') ?? '';

/** The month and year buttons of the header, open or closed. */
const monthButton = (expanded?: boolean) =>
  page.getByRole('button', { name: /, choose a month$/, expanded });
const yearButton = (expanded?: boolean) =>
  page.getByRole('button', { name: /, choose a year$/, expanded });

/** Names of the column headers, in order. */
const columns = () =>
  Array.from(el().shadowRoot!.querySelectorAll('th')).map((th) => th.getAttribute('aria-label'));

const focusedName = () => canon(deepActiveElement()?.getAttribute('aria-label'));

/** Records every event of a name fired on the element. */
function record<T extends Event>(name: string): T[] {
  const events: T[] = [];
  el().addEventListener(name, (e) => events.push(e as T));
  return events;
}

// ---------------------------------------------------------------------------
// Picking a date
// ---------------------------------------------------------------------------

describe('A user picks a single date', () => {
  it('opens on the month of the value', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    expect(heading()).toBe('December 2026');
    expect(el().month).toBe('2026-12');
  });

  it('sets the value and fires change on a click', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const changed = waitForEvent(el(), 'change');
    await userEvent.click(day('Tuesday, 1 December 2026').element());
    const event = await changed;
    expect(event).toBeInstanceOf(CalendarChangeEvent);
    expect((event as CalendarChangeEvent).value).toBe('2026-12-01');
    expect((event as CalendarChangeEvent).start).toBe('2026-12-01');
    expect((event as CalendarChangeEvent).end).toBe('2026-12-01');
    expect(el().value).toBe('2026-12-01');
    expect(el().getAttribute('value')).toBe('2026-12-01');
  });

  it('marks the picked day as selected', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await userEvent.click(day('Tuesday, 1 December 2026').element());
    await settle();
    expect(day('Tuesday, 1 December 2026', { selected: true }).elements()).toHaveLength(1);
    expect(day('Thursday, 17 December 2026', { selected: true }).elements()).toHaveLength(0);
  });

  it('does not fire change when the selected day is clicked again', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const changes = record('change');
    await userEvent.click(day('Thursday, 17 December 2026').element());
    await settle();
    expect(changes).toHaveLength(0);
  });

  it('fires select on every pick, even on the day already selected', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const selects = record<CalendarSelectEvent>('select');
    await userEvent.click(day('Thursday, 17 December 2026').element());
    await userEvent.click(day('Tuesday, 1 December 2026').element());
    await settle();
    expect(selects.every((e) => e instanceof CalendarSelectEvent)).toBe(true);
    expect(selects.map((e) => e.value)).toEqual(['2026-12-17', '2026-12-01']);
  });

  it('fires change before select', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const order: string[] = [];
    el().addEventListener('change', () => order.push('change'));
    el().addEventListener('select', () => order.push('select'));
    await userEvent.click(day('Tuesday, 1 December 2026').element());
    await settle();
    expect(order).toEqual(['change', 'select']);
  });
});

describe('A script changes the value', () => {
  it('moves the Tab stop to the new date', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    el().value = '2026-12-24';
    await settle();
    await tabInto(host); // previous
    await userEvent.tab(); // month
    await userEvent.tab(); // year
    await userEvent.tab(); // next
    await userEvent.tab(); // grid
    expect(focusedName()).toBe('Thursday, 24 December 2026');
  });

  it('leaves the day a user is on alone', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await userEvent.click(day('Thursday, 17 December 2026').element());
    await userEvent.keyboard('{ArrowRight}');
    el().value = '2026-12-24';
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    expect(focusedName()).toBe('Saturday, 19 December 2026');
  });

  it('empties the selection when the value attribute is removed', async () => {
    await mount(`<l-calendar selection="range" value="2026-12-01/2026-12-05"></l-calendar>`);
    el().removeAttribute('value');
    await settle();
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// View vs value
// ---------------------------------------------------------------------------

describe('Moving between months never changes the value', () => {
  it('moves to the next and previous month with the header buttons', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await userEvent.click(button('Next month').element());
    await settle();
    expect(heading()).toBe('January 2027');
    await userEvent.click(button('Previous month').element());
    await userEvent.click(button('Previous month').element());
    await settle();
    expect(heading()).toBe('November 2026');
    expect(el().value).toBe('2026-12-17');
  });

  it('fires month-change, and never change, when the user navigates', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const changes = record('change');
    const moved = waitForEvent(el(), 'month-change');
    await userEvent.click(button('Next month').element());
    const event = await moved;
    expect(event).toBeInstanceOf(CalendarMonthChangeEvent);
    expect((event as CalendarMonthChangeEvent).month).toBe('2027-01');
    await settle();
    expect(el().getAttribute('month')).toBe('2027-01');
    expect(changes).toHaveLength(0);
  });

  it('shows the month set by the parent, without firing month-change', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const moves = record('month-change');
    el().month = '2025-03';
    await settle();
    expect(heading()).toBe('March 2025');
    expect(moves).toHaveLength(0);
  });

  it('goes back to the selection when the parent clears month', async () => {
    await mount(`<l-calendar value="2026-12-17" month="2025-03"></l-calendar>`);
    expect(heading()).toBe('March 2025');
    el().month = '';
    await settle();
    expect(heading()).toBe('December 2026');
  });
});

describe('The header jumps to another month or year', () => {
  it('opens the months in place of the days, and closes them with the same button', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await userEvent.click(monthButton(false).element());
    await settle();
    expect(monthButton(true).elements()).toHaveLength(1);
    expect(page.getByRole('gridcell', { name: 'March 2026' }).elements()).toHaveLength(1);
    await userEvent.click(monthButton(true).element());
    await settle();
    expect(monthButton(false).elements()).toHaveLength(1);
    expect(heading()).toBe('December 2026');
  });

  it('opens a month, and fires month-change', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const moves = record<CalendarMonthChangeEvent>('month-change');
    await userEvent.click(monthButton().element());
    await settle();
    await userEvent.click(button('Previous year').element());
    await settle();
    expect(yearButton().element().textContent.trim()).toBe('2025');
    await userEvent.click(page.getByRole('gridcell', { name: 'March 2025' }).element());
    await settle();
    expect(heading()).toBe('March 2025');
    expect(moves.map((e) => e.month)).toEqual(['2025-03']);
    expect(el().value).toBe('2026-12-17');
  });

  it('lists the years a century each way, without pages', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await userEvent.click(yearButton(false).element());
    await settle();
    expect(yearButton(true).elements()).toHaveLength(1);
    const years = page.getByRole('gridcell').elements();
    // A century from today, widened to keep the year on show (2026) in the list.
    const year = Temporal.Now.plainDateISO().year;
    expect(years[0]?.textContent.trim()).toBe(String(Math.min(year, 2026) - 100));
    expect(years.at(-1)?.textContent.trim()).toBe(String(Math.max(year, 2026) + 100));
    // Nothing to page through: the list scrolls.
    expect(button('Previous year').elements()).toHaveLength(0);
  });

  it('lists only the years between min and max', async () => {
    await mount(`<l-calendar value="2026-12-17" min="2024-03-01" max="2028-06-30"></l-calendar>`);
    await userEvent.click(yearButton().element());
    await settle();
    const years = page
      .getByRole('gridcell')
      .elements()
      .map((cell: Element) => cell.textContent.trim());
    expect(years).toEqual(['2024', '2025', '2026', '2027', '2028']);
  });

  it('goes straight back to the days on a picked year, same month', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const moves = record<CalendarMonthChangeEvent>('month-change');
    await userEvent.click(yearButton().element());
    await settle();
    await userEvent.click(page.getByRole('gridcell', { name: '1990' }).element());
    await settle();
    expect(heading()).toBe('December 1990');
    expect(moves.map((e) => e.month)).toEqual(['1990-12']);
    expect(deepActiveElement()?.getAttribute('role')).toBe('gridcell');
  });

  it('switches from one chooser to the other', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await userEvent.click(monthButton().element());
    await settle();
    await userEvent.click(yearButton(false).element());
    await settle();
    expect(yearButton(true).elements()).toHaveLength(1);
    expect(monthButton(false).elements()).toHaveLength(1);
  });

  it('moves focus into the day grid after a month is picked', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await userEvent.click(monthButton().element());
    await settle();
    await userEvent.click(page.getByRole('gridcell', { name: 'March 2026' }).element());
    await settle();
    expect(deepActiveElement()?.getAttribute('role')).toBe('gridcell');
  });

  it('goes back to the days with Escape, without changing the month', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await tabInto(host); // previous
    await userEvent.tab(); // month
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(heading()).toBe('2026');
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(heading()).toBe('December 2026');
  });
});

// ---------------------------------------------------------------------------
// Range
// ---------------------------------------------------------------------------

describe('A user picks a range with two clicks', () => {
  const RANGE = `<l-calendar selection="range" value="2026-12-01/2026-12-05"></l-calendar>`;

  it('keeps the previous value after the first click', async () => {
    await mount(RANGE);
    const changes = record('change');
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await settle();
    expect(el().value).toBe('2026-12-01/2026-12-05');
    expect(changes).toHaveLength(0);
  });

  it('sets the range on the second click, in order, and fires change once', async () => {
    await mount(RANGE);
    const changes = record<CalendarChangeEvent>('change');
    await userEvent.click(day('Thursday, 17 December 2026').element());
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await settle();
    expect(el().value).toBe('2026-12-10/2026-12-17');
    expect(changes.map((e) => e.value)).toEqual(['2026-12-10/2026-12-17']);
    expect(changes.map((e) => [e.start, e.end])).toEqual([['2026-12-10', '2026-12-17']]);
  });

  it('asks for the end date after the first click', async () => {
    await mount(RANGE);
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await settle();
    expect(el().shadowRoot!.querySelector('[aria-live]')!.textContent).toContain(
      'Choose the end date',
    );
  });

  it('drops the first click when a script sets another range', async () => {
    await mount(RANGE);
    await userEvent.click(day('Thursday, 10 December 2026').element());
    el().value = '2026-12-20/2026-12-22';
    await settle();
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(3);
    // The next click starts a range: it does not end the old one.
    await userEvent.click(day('Tuesday, 15 December 2026').element());
    await settle();
    expect(el().value).toBe('2026-12-20/2026-12-22');
  });

  it('drops the first click when the calendar leaves the page', async () => {
    const cal = await mount(RANGE);
    await userEvent.click(day('Thursday, 10 December 2026').element());
    cal.remove();
    host.append(cal);
    await settle();
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(5);
  });

  it('fires select on the second click only, even when the range is unchanged', async () => {
    await mount(RANGE);
    const selects = record<CalendarSelectEvent>('select');
    await userEvent.click(day('Tuesday, 1 December 2026').element());
    await settle();
    expect(selects).toHaveLength(0);
    await userEvent.click(day('Saturday, 5 December 2026').element());
    await settle();
    expect(selects.map((e) => e.value)).toEqual(['2026-12-01/2026-12-05']);
  });

  it('previews the range under the pointer before the second click', async () => {
    await mount(RANGE);
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await userEvent.hover(day('Monday, 14 December 2026').element());
    await settle();
    const band = Array.from(el().shadowRoot!.querySelectorAll('td[data-band]')).map((td) =>
      td.getAttribute('data-date'),
    );
    expect(band).toEqual(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']);
  });

  it('spans months: the first click stays pending across navigation', async () => {
    await mount(RANGE);
    await userEvent.click(day('Monday, 28 December 2026').element());
    await userEvent.click(button('Next month').element());
    await settle();
    await userEvent.click(day('Monday, 4 January 2027').element());
    await settle();
    expect(el().value).toBe('2026-12-28/2027-01-04');
  });

  it('cancels the pending range with Escape and keeps the value', async () => {
    await mount(RANGE);
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await userEvent.keyboard('{Escape}');
    await userEvent.click(day('Friday, 18 December 2026').element());
    await settle();
    // The click after Escape starts a new range instead of ending the old one.
    expect(el().value).toBe('2026-12-01/2026-12-05');
  });

  it('stops the Escape that cancels a pending range from reaching the page', async () => {
    await mount(RANGE);
    const seen: KeyboardEvent[] = [];
    host.addEventListener('keydown', (e) => seen.push(e));
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await userEvent.keyboard('{Escape}');
    expect(seen.filter((e) => e.key === 'Escape')).toHaveLength(0);
    // With nothing to cancel, Escape goes through, so a popover can close.
    await userEvent.keyboard('{Escape}');
    expect(seen.filter((e) => e.key === 'Escape')).toHaveLength(1);
  });

  it('tells the page the start on the first click, and nothing more on the second', async () => {
    await mount(RANGE);
    const pending = record<CalendarPendingChangeEvent>('pending-change');
    await userEvent.click(day('Thursday, 10 December 2026').element());
    expect(pending.map((e) => e.start)).toEqual(['2026-12-10']);
    await userEvent.click(day('Friday, 18 December 2026').element());
    expect(el().value).toBe('2026-12-10/2026-12-18');
    expect(pending).toHaveLength(1);
  });

  it('tells the page with an empty start that Escape dropped the range', async () => {
    await mount(RANGE);
    const pending = record<CalendarPendingChangeEvent>('pending-change');
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await userEvent.keyboard('{Escape}');
    expect(pending.map((e) => e.start)).toEqual(['2026-12-10', '']);
    // Nothing is pending any more: another Escape has nothing to tell.
    await userEvent.keyboard('{Escape}');
    expect(pending).toHaveLength(2);
  });

  it('stays quiet when a script drops the range', async () => {
    await mount(RANGE);
    const pending = record<CalendarPendingChangeEvent>('pending-change');
    await userEvent.click(day('Thursday, 10 December 2026').element());
    el().value = '2026-12-20/2026-12-22';
    await settle();
    expect(pending.map((e) => e.start)).toEqual(['2026-12-10']);
  });

  it('starts no range on a disabled day', async () => {
    const cal = await mount(RANGE);
    cal.isDateDisabled = (date) => date === '2026-12-12';
    await settle();
    const pending = record('pending-change');
    await userEvent.click(day('Saturday, 12 December 2026').element(), { force: true });
    expect(pending).toHaveLength(0);
  });

  it('has no half-picked range with a single date', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const pending = record('pending-change');
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await userEvent.keyboard('{Escape}');
    expect(el().value).toBe('2026-12-10');
    expect(pending).toHaveLength(0);
  });

  it('selects every day of the range', async () => {
    await mount(RANGE);
    const selected = page.getByRole('gridcell', { selected: true }).elements();
    expect(selected).toHaveLength(5);
  });

  it('lets a range cover disabled days: only its two ends must be selectable', async () => {
    const cal = await mount(RANGE);
    cal.isDateDisabled = (date) => date === '2026-12-12';
    await settle();
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await userEvent.click(day('Monday, 14 December 2026').element());
    await settle();
    expect(el().value).toBe('2026-12-10/2026-12-14');
  });

  it('drops a range value when the selection becomes single', async () => {
    await mount(RANGE);
    el().selection = 'single';
    await settle();
    expect(el().value).toBe('');
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(0);
  });

  it('drops a single date when the selection becomes range', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    el().selection = 'range';
    await settle();
    expect(el().value).toBe('');
  });
});

describe('A user sets one end of a range', () => {
  const ONE_END = (end: string) =>
    `<l-calendar selection="range" active-end="${end}" value="2026-12-07/2026-12-11"></l-calendar>`;
  const band = () =>
    Array.from(el().shadowRoot!.querySelectorAll('td[data-band]')).map((td) =>
      td.getAttribute('data-date'),
    );
  const prompt = () => el().shadowRoot!.querySelector('[aria-live]')!.textContent ?? '';

  it('moves the start with one click, keeping the end, and fires change and select', async () => {
    await mount(ONE_END('start'));
    const changes = record<CalendarChangeEvent>('change');
    const selects = record<CalendarSelectEvent>('select');
    const pending = record('pending-change');
    await userEvent.click(day('Thursday, 3 December 2026').element());
    await settle();
    expect(pending).toHaveLength(0);
    expect(el().value).toBe('2026-12-03/2026-12-11');
    expect(changes.map((e) => e.value)).toEqual(['2026-12-03/2026-12-11']);
    expect(selects.map((e) => e.value)).toEqual(['2026-12-03/2026-12-11']);
  });

  it('moves the end with one click, keeping the start', async () => {
    await mount(ONE_END('end'));
    await userEvent.click(day('Thursday, 17 December 2026').element());
    await settle();
    expect(el().value).toBe('2026-12-07/2026-12-17');
  });

  it('selects the day alone when it falls past the other end', async () => {
    await mount(ONE_END('start'));
    await userEvent.click(day('Thursday, 17 December 2026').element());
    await settle();
    expect(el().value).toBe('2026-12-17/2026-12-17');

    el().activeEnd = 'end';
    await settle();
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await settle();
    expect(el().value).toBe('2026-12-10/2026-12-10');
  });

  it('selects the day alone when there is no range yet', async () => {
    await mount(`<l-calendar selection="range" active-end="end" month="2026-12"></l-calendar>`);
    await userEvent.click(day('Thursday, 10 December 2026').element());
    await settle();
    expect(el().value).toBe('2026-12-10/2026-12-10');
  });

  it('previews the range the day under the pointer would give, without selecting it', async () => {
    await mount(ONE_END('end'));
    await userEvent.hover(day('Monday, 14 December 2026').element());
    await settle();
    expect(band()).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
    ]);
    expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(5);
  });

  it('stops previewing when the focus leaves the grid', async () => {
    await mount(`${ONE_END('end')}<button>After</button>`);
    await tabInto(host); // previous
    await userEvent.tab(); // month
    await userEvent.tab(); // year
    await userEvent.tab(); // next
    await userEvent.tab(); // grid, on the end of the range
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await settle();
    expect(band()).toHaveLength(7);
    await userEvent.tab();
    await settle();
    expect(document.activeElement?.textContent).toBe('After');
    expect(band()).toHaveLength(5);
  });

  it('says which end the next click sets', async () => {
    await mount(ONE_END('start'));
    expect(prompt()).toContain('Choose the start date');
    el().activeEnd = 'end';
    await settle();
    expect(prompt()).toContain('Choose the end date');
  });
});

// ---------------------------------------------------------------------------
// Limits and marks
// ---------------------------------------------------------------------------

describe('Limits keep some days out of reach', () => {
  it('opens on the month of max when max is past', async () => {
    await mount(`<l-calendar max="2020-06-15"></l-calendar>`);
    expect(heading()).toBe('June 2020');
  });

  it('opens on the month of min when min is to come', async () => {
    await mount(`<l-calendar min="2098-06-15"></l-calendar>`);
    expect(heading()).toBe('June 2098');
  });

  it('comes back to the limits in one step from a month out of them', async () => {
    await mount(`<l-calendar month="2026-12" max="2020-06-15"></l-calendar>`);
    await userEvent.click(monthButton().element());
    await settle();
    expect(heading()).toBe('2020');
    await userEvent.click(monthButton().element());
    await settle();
    await userEvent.click(button('Previous month').element());
    await settle();
    expect(heading()).toBe('June 2020');
  });

  it('disables the days before min and after max', async () => {
    await mount(`<l-calendar value="2026-12-17" min="2026-12-05" max="2026-12-20"></l-calendar>`);
    expect(day('Friday, 4 December 2026', { disabled: true }).elements()).toHaveLength(1);
    expect(day('Saturday, 5 December 2026', { disabled: false }).elements()).toHaveLength(1);
    expect(day('Monday, 21 December 2026', { disabled: true }).elements()).toHaveLength(1);
  });

  it('ignores a click on a disabled day', async () => {
    await mount(`<l-calendar value="2026-12-17" max="2026-12-20"></l-calendar>`);
    const changes = record('change');
    await userEvent.click(day('Monday, 21 December 2026').element(), { force: true });
    await settle();
    expect(el().value).toBe('2026-12-17');
    expect(changes).toHaveLength(0);
  });

  it('stops the header buttons at the months of min and max', async () => {
    await mount(`<l-calendar value="2026-12-17" min="2026-12-05" max="2026-12-20"></l-calendar>`);
    expect(button('Previous month').element().getAttribute('aria-disabled')).toBe('true');
    expect(button('Next month').element().getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(button('Next month').element(), { force: true });
    await settle();
    expect(heading()).toBe('December 2026');
  });

  describe('relative to today', () => {
    // These depend on the real date: work it out when the test runs.
    const now = () => Temporal.Now.plainDateISO();
    const iso = (date: Temporal.PlainDate) => date.toString();
    const monthOfDate = (date: Temporal.PlainDate) => iso(date).slice(0, 7);
    const isOff = (date: Temporal.PlainDate) =>
      el()
        .shadowRoot!.querySelector(`td[data-date="${iso(date)}"]`)!
        .getAttribute('aria-disabled');
    // Yesterday, today and tomorrow are not always in the same month: show the day's own.
    const isOffInItsMonth = async (date: Temporal.PlainDate) => {
      el().month = monthOfDate(date);
      await settle();
      return isOff(date);
    };

    it('disables the days before today with disable-past, and keeps today', async () => {
      const yesterday = now().subtract({ days: 1 });
      await mount(`<l-calendar disable-past month="${monthOfDate(yesterday)}"></l-calendar>`);
      expect(isOff(yesterday)).toBe('true');
      expect(await isOffInItsMonth(now())).toBeNull();
      expect(await isOffInItsMonth(now().add({ days: 1 }))).toBeNull();
    });

    it('disables the days after today with disable-future, and keeps today', async () => {
      const tomorrow = now().add({ days: 1 });
      await mount(`<l-calendar disable-future month="${monthOfDate(tomorrow)}"></l-calendar>`);
      expect(isOff(tomorrow)).toBe('true');
      expect(await isOffInItsMonth(now())).toBeNull();
      expect(await isOffInItsMonth(now().subtract({ days: 1 }))).toBeNull();
    });

    it('uses today when min is earlier, the later of the two bounds', async () => {
      const min = now().subtract({ days: 10 });
      const between = now().subtract({ days: 5 });
      await mount(
        `<l-calendar disable-past min="${iso(min)}" month="${monthOfDate(between)}"></l-calendar>`,
      );
      expect(isOff(between)).toBe('true');
    });

    it('keeps min when it is later than today', async () => {
      const min = now().add({ days: 10 });
      const between = now().add({ days: 5 });
      await mount(
        `<l-calendar disable-past min="${iso(min)}" month="${monthOfDate(between)}"></l-calendar>`,
      );
      expect(isOff(between)).toBe('true');
    });

    it('uses today when max is later, the earlier of the two bounds', async () => {
      const max = now().add({ days: 10 });
      const between = now().add({ days: 5 });
      await mount(
        `<l-calendar disable-future max="${iso(max)}" month="${monthOfDate(between)}"></l-calendar>`,
      );
      expect(isOff(between)).toBe('true');
    });

    it('moves the bound of disable-past to the new day at midnight', async () => {
      let date = Temporal.PlainDate.from('2026-12-17');
      vi.spyOn(Temporal.Now, 'plainDateISO').mockImplementation(() => date);
      // The calendar is mounted 50 ms before midnight.
      vi.spyOn(Temporal.Now, 'zonedDateTimeISO').mockReturnValueOnce(
        Temporal.ZonedDateTime.from('2026-12-17T23:59:59.950[UTC]'),
      );
      await mount(`<l-calendar disable-past month="2026-12"></l-calendar>`);
      expect(isOff(date)).toBeNull();
      const yesterday = date;
      date = date.add({ days: 1 });
      await new Promise((r) => setTimeout(r, 150));
      await settle();
      expect(isOff(yesterday)).toBe('true');
      expect(isOff(date)).toBeNull();
    });

    it('shows the new day when the calendar comes back to the page later', async () => {
      const cal = await mount(`<l-calendar month="2026-12"></l-calendar>`);
      cal.remove();
      vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2026-12-09'));
      host.append(cal);
      await settle();
      const current = el().shadowRoot!.querySelector('[aria-current="date"]')!;
      expect(current.getAttribute('data-date')).toBe('2026-12-09');
    });

    it('stops the next button at the current month with disable-future', async () => {
      await mount(`<l-calendar disable-future></l-calendar>`);
      expect(button('Next month').element().getAttribute('aria-disabled')).toBe('true');
      expect(button('Previous month').element().getAttribute('aria-disabled')).toBeNull();
    });
  });

  it('disables the days isDateDisabled returns true for', async () => {
    const cal = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    cal.isDateDisabled = (date) => [0, 6].includes(new Date(`${date}T00:00Z`).getUTCDay());
    await settle();
    expect(day('Saturday, 19 December 2026', { disabled: true }).elements()).toHaveLength(1);
    expect(day('Friday, 18 December 2026', { disabled: false }).elements()).toHaveLength(1);
  });
});

describe('Marked days', () => {
  it('names a marked day with the marked label', async () => {
    await mount(
      `<l-calendar value="2026-12-17" marks="2026-12-02 2026-12-09" mark-label="meter reading"></l-calendar>`,
    );
    expect(day('Wednesday, 2 December 2026, meter reading').elements()).toHaveLength(1);
    expect(day('Thursday, 3 December 2026').elements()).toHaveLength(1);
  });

  it('falls back to a localized label', async () => {
    await mount(`<l-calendar value="2026-12-17" marks="2026-12-02"></l-calendar>`);
    expect(day('Wednesday, 2 December 2026, marked').elements()).toHaveLength(1);
  });

  it('reads an attribute separated by commas, as a framework writes an array', async () => {
    await mount(`<l-calendar value="2026-12-17" marks="2026-12-02,2026-12-09"></l-calendar>`);
    expect(day('Wednesday, 9 December 2026, marked').elements()).toHaveLength(1);
  });

  it('redraws the marks when a new array is assigned', async () => {
    const cal = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    cal.marks = ['2026-12-04'];
    await settle();
    expect(day('Friday, 4 December 2026, marked').elements()).toHaveLength(1);
  });
});

describe('A page names the state of its days', () => {
  /** Days with a reading, past days without one, and days to come. */
  const withStates = async (attributes = 'value="2026-12-17"') => {
    const cal = await mount(`<l-calendar month="2026-12" ${attributes}></l-calendar>`);
    cal.dayState = (date) => {
      if (date > '2026-12-20') return undefined;
      return Number(date.slice(8)) % 2
        ? { part: 'reading' }
        : { part: 'gap', label: 'no reading that day' };
    };
    await settle();
    return cal;
  };
  const parts = (date: string) =>
    [...el().shadowRoot!.querySelector(`[data-date="${date}"] [part]`)!.part].sort();

  it('adds the name of the state to the parts of the day, and none to a day without a state', async () => {
    await withStates();
    expect(parts('2026-12-03')).toEqual(['day', 'reading']);
    expect(parts('2026-12-04')).toEqual(['day', 'gap']);
    expect(parts('2026-12-24')).toEqual(['day']);
  });

  it('reads the label of the state after the date and the mark (WCAG 1.3.1)', async () => {
    await withStates('value="2026-12-17" marks="2026-12-04" mark-label="note"');
    expect(day('Friday, 4 December 2026, note, no reading that day').elements()).toHaveLength(1);
    // A state without a label leaves the name as it is.
    expect(day('Thursday, 3 December 2026').elements()).toHaveLength(1);
  });

  it('tells two kinds of disabled day apart', async () => {
    const cal = await withStates();
    cal.isDateDisabled = (date) => date > '2026-12-20' || Number(date.slice(8)) % 2 === 0;
    await settle();
    expect(parts('2026-12-04')).toEqual(['day', 'day-disabled', 'gap']);
    expect(parts('2026-12-24')).toEqual(['day', 'day-disabled']);
  });

  it('takes the state off a selected day, so its fill shows, but still reads its label', async () => {
    await withStates('value="2026-12-04"');
    expect(parts('2026-12-04')).toEqual(['day', 'day-selected']);
    expect(
      day('Friday, 4 December 2026, no reading that day', { selected: true }).elements(),
    ).toHaveLength(1);
  });

  it('leaves a selected day no other state a page could paint over its fill', async () => {
    const now = Temporal.Now.plainDateISO().toString();
    const cal = await mount(`<l-calendar value="${now}" marks="${now}"></l-calendar>`);
    cal.isDateDisabled = () => true;
    await settle();
    expect(parts(now)).toEqual(['day', 'day-selected']);
  });

  it('names the ends of a range and the days between them', async () => {
    await withStates('selection="range" value="2026-12-08/2026-12-11"');
    expect(parts('2026-12-08')).toEqual(['day', 'day-selected']);
    expect(parts('2026-12-09')).toEqual(['day', 'day-in-range', 'reading']);
    expect(parts('2026-12-11')).toEqual(['day', 'day-selected']);
  });

  it('names marked days and days of other months', async () => {
    await withStates('value="2026-12-17" marks="2026-12-24" with-outside-days');
    expect(parts('2026-12-24')).toEqual(['day', 'day-marked']);
    // A day in the past, so it is never today as well.
    expect(parts('2026-11-30')).toContain('day-outside');
  });

  it('names today', async () => {
    const now = Temporal.Now.plainDateISO().toString();
    await mount(`<l-calendar></l-calendar>`);
    expect(parts(now)).toEqual(['day', 'day-today']);
  });

  it('draws the days again when a new function is assigned', async () => {
    const cal = await withStates();
    cal.dayState = () => ({ part: 'full', label: 'fully booked' });
    await settle();
    expect(parts('2026-12-03')).toEqual(['day', 'full']);
    expect(day('Thursday, 3 December 2026, fully booked').elements()).toHaveLength(1);
  });
});

describe('The week follows the language', () => {
  it('starts on Monday in British English', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`, 'en-GB');
    expect(columns()[0]).toBe('Monday');
  });

  it('starts on Sunday in American English', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`, 'en-US');
    expect(columns()[0]).toBe('Sunday');
  });

  it('names days and months in French', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`, 'fr');
    expect(heading()).toBe('Décembre 2026');
    expect(columns()[0]).toBe('lundi');
    expect(button('Mois suivant').elements()).toHaveLength(1);
  });

  it('names the month in the calendar of its language', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`, 'th-TH');
    // The Thai locale counts years in the Buddhist era: 2026 is 2569.
    expect(heading()).toContain('2569');
  });

  it('numbers a Gregorian month from 1 in a language that counts other months', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`, 'fa-IR');
    const days = Array.from(el().shadowRoot!.querySelectorAll('td[data-date]')).map((td) =>
      td.textContent.trim(),
    );
    const digits = new Intl.NumberFormat('fa-IR');
    expect(days).toEqual(Array.from({ length: 31 }, (_, i) => digits.format(i + 1)));
    // The month and year buttons read in the same order as the name of the grid.
    const titles = Array.from(el().shadowRoot!.querySelectorAll('.title'));
    expect(titles.map((title) => title.textContent.trim()).join(' ')).toBe(heading());
  });

  it('falls back to English when the language tag is not valid', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`, 'en_US');
    expect(heading()).toBe('December 2026');
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Week numbers', () => {
  const rowHeader = (name: string) => page.getByRole('rowheader', { name });

  it('shows none by default', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    expect(page.getByRole('rowheader').elements()).toHaveLength(0);
  });

  const weekNames = () =>
    page
      .getByRole('rowheader')
      .elements()
      .map((header: Element) => header.getAttribute('aria-label'));

  it('names each week that shows a day with with-week-numbers', async () => {
    await mount(`<l-calendar value="2026-12-17" with-week-numbers></l-calendar>`);
    expect(page.getByRole('columnheader', { name: 'Week' }).elements()).toHaveLength(1);
    // The sixth row holds no day of December: it carries no number.
    expect(weekNames()).toEqual(['Week 49', 'Week 50', 'Week 51', 'Week 52', 'Week 53']);
  });

  it('numbers all six weeks when the days of the other months show', async () => {
    await mount(`<l-calendar value="2026-12-17" with-week-numbers with-outside-days></l-calendar>`);
    expect(weekNames()).toEqual(['Week 49', 'Week 50', 'Week 51', 'Week 52', 'Week 53', 'Week 1']);
  });

  it('numbers a week across New Year by its Thursday, as ISO 8601 does', async () => {
    // 28 December 2026 to 3 January 2027: the Thursday falls in 2026, week 53.
    await mount(`<l-calendar month="2027-01" with-week-numbers></l-calendar>`);
    const first = rowHeader('Week 53').element().closest('tr')!;
    expect(first.querySelector('[data-date="2027-01-01"]')).not.toBeNull();
    expect(rowHeader('Week 1').elements()).toHaveLength(1);
  });

  it('numbers a week that starts on Sunday by its Thursday', async () => {
    await mount(`<l-calendar value="2026-12-17" with-week-numbers></l-calendar>`, 'en-US');
    // 13 to 19 December 2026: Thursday the 17th is in ISO week 51.
    const row = rowHeader('Week 51').element().closest('tr') as HTMLTableRowElement;
    expect(row.querySelector('td')?.getAttribute('data-date')).toBe('2026-12-13');
    expect(row.querySelector('[data-date="2026-12-17"]')).not.toBeNull();
  });
});

describe('Days of the neighbouring months', () => {
  it('stay hidden by default', async () => {
    await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    expect(day('Monday, 30 November 2026').elements()).toHaveLength(0);
    expect(day('Friday, 1 January 2027').elements()).toHaveLength(0);
  });

  it('fill the six weeks with with-outside-days', async () => {
    // December 2026 starts on a Tuesday: Monday 30 November opens the grid.
    await mount(`<l-calendar value="2026-12-17" with-outside-days></l-calendar>`);
    expect(day('Monday, 30 November 2026').elements()).toHaveLength(1);
    expect(day('Sunday, 10 January 2027').elements()).toHaveLength(1);
  });

  it('picks a day of the next month and moves the view to it', async () => {
    await mount(`<l-calendar value="2026-12-17" with-outside-days></l-calendar>`);
    const changes = record('month-change');
    await userEvent.click(day('Saturday, 2 January 2027').element());
    await settle();
    expect(el().value).toBe('2027-01-02');
    expect(heading()).toBe('January 2027');
    expect(changes).toHaveLength(1);
  });

  it('ignores a click on a disabled day of the next month', async () => {
    await mount(`<l-calendar value="2026-12-17" max="2026-12-31" with-outside-days></l-calendar>`);
    await userEvent.click(day('Saturday, 2 January 2027').element(), { force: true });
    await settle();
    expect(el().value).toBe('2026-12-17');
    expect(heading()).toBe('December 2026');
  });
});

describe('The grid keeps its height', () => {
  it('always draws six weeks, even for a month that fits in four', async () => {
    // February 2027 starts on a Monday and has 28 days: four weeks.
    await mount(`<l-calendar month="2027-02"></l-calendar>`);
    expect(el().shadowRoot!.querySelectorAll('tbody tr')).toHaveLength(6);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes a grid named by the month in view (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      expect(page.getByRole('grid', { name: 'December 2026' }).elements()).toHaveLength(1);
    });

    it('names every day with its full date (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      expect(day('Thursday, 31 December 2026').elements()).toHaveLength(1);
    });

    it('marks the selected day with aria-selected (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      expect(page.getByRole('gridcell', { selected: true }).elements()).toHaveLength(1);
      expect(day('Thursday, 17 December 2026', { selected: true }).elements()).toHaveLength(1);
    });

    it('marks today with aria-current="date"', async () => {
      await mount(`<l-calendar></l-calendar>`);
      const current = el().shadowRoot!.querySelectorAll('[aria-current="date"]');
      expect(current).toHaveLength(1);
      const now = new Date();
      expect(current[0].getAttribute('aria-label')).toContain(String(now.getFullYear()));
    });

    it('marks a range grid as multi-selectable', async () => {
      await mount(`<l-calendar selection="range"></l-calendar>`);
      expect(
        el().shadowRoot!.querySelector('[role="grid"]')!.getAttribute('aria-multiselectable'),
      ).toBe('true');
    });

    it('groups the buttons and the grid under label (WCAG 1.3.1)', async () => {
      await mount(`<l-calendar label="Delivery date" value="2026-12-17"></l-calendar>`);
      const group = page.getByRole('group', { name: 'Delivery date' });
      expect(group.elements()).toHaveLength(1);
      expect(group.getByRole('grid', { name: 'December 2026' }).elements()).toHaveLength(1);
      el().label = '';
      await settle();
      expect(page.getByRole('group').elements()).toHaveLength(0);
    });

    it('names the header buttons, and says what the month and year buttons open', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      expect(button('Previous month').elements()).toHaveLength(1);
      expect(button('Next month').elements()).toHaveLength(1);
      expect(button('December, choose a month').elements()).toHaveLength(1);
      expect(button('2026, choose a year').elements()).toHaveLength(1);
      // Disclosure buttons: they say whether their chooser is open.
      expect(monthButton(false).elements()).toHaveLength(1);
      expect(yearButton(false).elements()).toHaveLength(1);
    });

    it('announces the month in a polite live region', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      await userEvent.click(button('Next month').element());
      await settle();
      const live = el().shadowRoot!.querySelector('[aria-live="polite"]')!;
      expect(live.textContent.trim()).toBe('January 2027');
    });
  });

  describe('Keyboard interaction (APG date picker grid)', () => {
    it('moves by day and by week with the arrow keys (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      await tabInto(host); // previous
      await userEvent.tab(); // month
      await userEvent.tab(); // year
      await userEvent.tab(); // next
      await userEvent.tab(); // grid
      expect(focusedName()).toBe('Thursday, 17 December 2026');
      await userEvent.keyboard('{ArrowRight}');
      expect(focusedName()).toBe('Friday, 18 December 2026');
      await userEvent.keyboard('{ArrowDown}');
      expect(focusedName()).toBe('Friday, 25 December 2026');
      await userEvent.keyboard('{ArrowLeft}');
      expect(focusedName()).toBe('Thursday, 24 December 2026');
      await userEvent.keyboard('{ArrowUp}');
      expect(focusedName()).toBe('Thursday, 17 December 2026');
    });

    it('goes to the start and end of the week with Home and End', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      await userEvent.click(day('Thursday, 17 December 2026').element());
      await userEvent.keyboard('{Home}');
      expect(focusedName()).toBe('Monday, 14 December 2026');
      await userEvent.keyboard('{End}');
      expect(focusedName()).toBe('Sunday, 20 December 2026');
    });

    it('changes month with PageUp and PageDown, year with Shift', async () => {
      await mount(`<l-calendar value="2026-12-31"></l-calendar>`);
      await userEvent.click(day('Thursday, 31 December 2026').element());
      await userEvent.keyboard('{PageDown}');
      await settle();
      expect(focusedName()).toBe('Sunday, 31 January 2027');
      await userEvent.keyboard('{PageDown}');
      await settle();
      // February has 28 days: the day is clamped.
      expect(focusedName()).toBe('Sunday, 28 February 2027');
      await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');
      await settle();
      expect(focusedName()).toBe('Saturday, 28 February 2026');
      expect(heading()).toBe('February 2026');
    });

    it('crosses into the next month with the arrows and fires month-change', async () => {
      await mount(`<l-calendar value="2026-12-31"></l-calendar>`);
      await userEvent.click(day('Thursday, 31 December 2026').element());
      const moved = waitForEvent(el(), 'month-change');
      await userEvent.keyboard('{ArrowRight}');
      expect(((await moved) as CalendarMonthChangeEvent).month).toBe('2027-01');
      await settle();
      expect(focusedName()).toBe('Friday, 1 January 2027');
    });

    it('selects the focused day with Enter and Space', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      await userEvent.click(day('Thursday, 17 December 2026').element());
      await userEvent.keyboard('{ArrowRight}{Enter}');
      expect(el().value).toBe('2026-12-18');
      await userEvent.keyboard('{ArrowRight} ');
      expect(el().value).toBe('2026-12-19');
    });

    it('picks once when Enter is held down', async () => {
      await mount(`<l-calendar selection="range" value="2026-12-01/2026-12-05"></l-calendar>`);
      await userEvent.click(day('Thursday, 10 December 2026').element());
      await userEvent.keyboard('{Escape}{ArrowRight}{Enter>3/}');
      await settle();
      // Only the start is picked: the range waits for its end.
      expect(el().value).toBe('2026-12-01/2026-12-05');
      expect(day('Friday, 11 December 2026', { selected: true }).elements()).toHaveLength(1);
    });

    it('picks the day that has focus, however it got there', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      // A screen reader moves focus by script, without a key the grid could see.
      (day('Thursday, 24 December 2026').element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');
      expect(el().value).toBe('2026-12-24');
    });

    it('picks a range from the keyboard, with a preview on the focused day', async () => {
      await mount(`<l-calendar selection="range"></l-calendar>`);
      el().month = '2026-12';
      await settle();
      await userEvent.click(day('Thursday, 10 December 2026').element());
      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      await settle();
      expect(el().shadowRoot!.querySelectorAll('td[data-band]')).toHaveLength(3);
      await userEvent.keyboard('{Enter}');
      expect(el().value).toBe('2026-12-10/2026-12-12');
    });

    for (const [name, key] of [
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ]) {
      it(`tells the page the start picked with ${name}`, async () => {
        await mount(`<l-calendar selection="range" value="2026-12-01/2026-12-05"></l-calendar>`);
        const pending = record<CalendarPendingChangeEvent>('pending-change');
        el().focus();
        await settle();
        await userEvent.keyboard(`{ArrowRight}${key}`);
        expect(pending.map((e) => e.start)).toEqual(['2026-12-06']);
      });
    }

    it('keeps the preview when a key moves to another month', async () => {
      await mount(`<l-calendar selection="range" month="2026-12"></l-calendar>`);
      await userEvent.click(day('Tuesday, 1 December 2026').element());
      await userEvent.keyboard('{ArrowLeft}');
      await settle();
      expect(focusedName()).toBe('Monday, 30 November 2026');
      const band = Array.from(el().shadowRoot!.querySelectorAll('td[data-band]'));
      expect(band.map((td) => td.getAttribute('data-date'))).toEqual(['2026-11-30']);
    });

    it('keeps the preview on the key, not on the pointer at rest, once the month is in place', async () => {
      await mount(`<l-calendar selection="range" month="2026-12"></l-calendar>`);
      await userEvent.click(day('Tuesday, 8 December 2026').element());
      await userEvent.keyboard('{PageUp}');
      await settle();
      const calendar = el().shadowRoot!.querySelector('.calendar')!;
      await expect.poll(() => calendar.hasAttribute('data-turn')).toBe(false);
      // The browser looks for what is under the pointer again when it next draws.
      for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r));
      expect(focusedName()).toBe('Sunday, 8 November 2026');
      expect(el().shadowRoot!.querySelector('td[data-start]')?.getAttribute('data-date')).toBe(
        '2026-11-08',
      );
    });

    it('previews the day that a scroll brings under the pointer', async () => {
      await mount(`<l-calendar selection="range" month="2026-12"></l-calendar>`);
      host.style.paddingBlock = '100px 3000px';
      const start = day('Tuesday, 8 December 2026').element();
      await userEvent.click(start);
      const below = day('Tuesday, 15 December 2026').element();
      window.scrollBy(0, below.getBoundingClientRect().y - start.getBoundingClientRect().y);
      await expect
        .poll(() => el().shadowRoot!.querySelector('td[data-end]')?.getAttribute('data-date'))
        .toBe('2026-12-15');
    });

    it('leaves the focus where the user moved it while the next month comes in', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      const after = document.createElement('button');
      host.append(after);
      await userEvent.click(day('Thursday, 17 December 2026').element());
      // Right after the key, as with a quick Tab: before the month is drawn.
      el().addEventListener('month-change', () => queueMicrotask(() => after.focus()));
      await userEvent.keyboard('{PageDown}');
      await settle();
      expect(heading()).toBe('January 2027');
      expect(document.activeElement).toBe(after);
    });

    it('follows every key of a fast series across two months', async () => {
      await mount(`<l-calendar value="2026-12-30"></l-calendar>`);
      await userEvent.click(day('Wednesday, 30 December 2026').element());
      await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');
      await settle();
      expect(focusedName()).toBe('Sunday, 3 January 2027');
    });

    it('does not move past min or max', async () => {
      await mount(`<l-calendar value="2026-12-17" min="2026-12-15" max="2026-12-20"></l-calendar>`);
      await userEvent.click(day('Thursday, 17 December 2026').element());
      await userEvent.keyboard('{ArrowUp}');
      expect(focusedName()).toBe('Tuesday, 15 December 2026');
      await userEvent.keyboard('{PageDown}');
      expect(focusedName()).toBe('Sunday, 20 December 2026');
    });

    it('moves through the month view with the arrows and opens a month with Enter', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      await tabInto(host); // previous
      await userEvent.tab(); // month
      await userEvent.keyboard('{Enter}');
      await settle();
      await userEvent.tab(); // year
      await userEvent.tab(); // next
      await userEvent.tab(); // grid
      expect(focusedName()).toBe('December 2026');
      await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
      expect(focusedName()).toBe('August 2026');
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(heading()).toBe('August 2026');
    });
  });

  describe('Focus management', () => {
    it('gives the grid a single Tab stop (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      const stops = el().shadowRoot!.querySelectorAll('table [tabindex="0"]');
      expect(stops).toHaveLength(1);
      expect(canon(stops[0].getAttribute('aria-label'))).toBe('Thursday, 17 December 2026');
    });

    it('puts the Tab stop on the 1st when neither the value nor today is in view', async () => {
      await mount(`<l-calendar value="2026-12-17" month="2020-02"></l-calendar>`);
      const stop = el().shadowRoot!.querySelector('table [tabindex="0"]')!;
      expect(canon(stop.getAttribute('aria-label'))).toBe('Saturday, 1 February 2020');
    });

    it('focus() lands on the day that takes Tab, for a host opening it in a popover', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
      // The embedding element calls focus() on the calendar; that call is the API under test.
      el().focus();
      await settle();
      expect(focusedName()).toBe('Thursday, 17 December 2026');
    });

    it('leaves the calendar with Tab (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(`<l-calendar value="2026-12-17"></l-calendar><button>After</button>`);
      await tabInto(host); // previous
      await userEvent.tab(); // month
      await userEvent.tab(); // year
      await userEvent.tab(); // next
      await userEvent.tab(); // the grid
      expect(focusedName()).toBe('Thursday, 17 December 2026');
      await userEvent.tab();
      expect(document.activeElement?.textContent).toBe('After');
    });

    it('keeps focus on a header button that reaches its limit', async () => {
      await mount(`<l-calendar value="2026-12-17" max="2027-01-31"></l-calendar>`);
      await tabInto(host); // previous
      await userEvent.tab(); // month
      await userEvent.tab(); // year
      await userEvent.tab(); // next
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(heading()).toBe('January 2027');
      expect(button('Next month').element().getAttribute('aria-disabled')).toBe('true');
      expect(focusedName()).toBe('Next month');
    });
  });
});
