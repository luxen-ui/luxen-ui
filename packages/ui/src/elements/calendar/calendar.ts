import { html, nothing, unsafeCSS } from 'lit';
import type { PropertyValues, TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { focusedElement } from '../../shared/focused-element.js';
import { cls } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import rawStyles from './calendar.shadow.css?inline';
import {
  addDays,
  addMonths,
  clamp,
  daysInMonth,
  firstDayOfWeek,
  firstOfMonth,
  isDate,
  isMonth,
  monthOf,
  parseRange,
  today,
  weekday,
} from './date.js';
import {
  CalendarChangeEvent,
  CalendarMonthChangeEvent,
  CalendarPendingChangeEvent,
  CalendarSelectEvent,
} from './events.js';
export {
  CalendarChangeEvent,
  CalendarMonthChangeEvent,
  CalendarPendingChangeEvent,
  CalendarSelectEvent,
} from './events.js';

const styles = unsafeCSS(rawStyles);

/** `startViewTransition()` on an element: Chrome and Edge 147+, not in lib.dom yet. */
type TransitionScope = HTMLElement & {
  startViewTransition?: Document['startViewTransition'];
};

/** Months turned faster than this (ms) show at once: each slide would cut the one before. */
const CHAINED_TURN = 300;

type View = 'days' | 'months' | 'years';

interface CalendarEventMap {
  change: CalendarChangeEvent;
  select: CalendarSelectEvent;
}

/** Formats a `Temporal.PlainDate` for a language. */
interface DateFormat {
  format(date: Temporal.PlainDate): string;
}

const formatters = new Map<string, DateFormat>();

/**
 * Calendars whose months are the Gregorian ones, under another year count. The
 * grid lays out a Gregorian month, so a language that counts other months
 * (Persian, Islamic…) is formatted in the Gregorian calendar instead.
 */
const SAME_MONTHS = new Set(['gregory', 'iso8601', 'buddhist', 'japanese', 'roc']);

/** The page's language, or English when its tag is not valid (`en_US`): `Intl` throws on those. */
function validLang(lang: string): string {
  try {
    return Intl.getCanonicalLocales(lang)[0] ?? 'en';
  } catch {
    return 'en';
  }
}

/** Formats in the language's own calendar when its months are the Gregorian ones, else in the Gregorian one. */
function dateTimeFormat(lang: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const format = new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC' });
  if (SAME_MONTHS.has(format.resolvedOptions().calendar)) return format;
  return new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC', calendar: 'gregory' });
}

/**
 * A cached date formatter. It formats the date's UTC midnight in UTC rather
 * than the `PlainDate` itself, so a Temporal polyfill works as well as the
 * native API, and the locale's own year count (Buddhist…) still applies.
 */
function formatter(lang: string, options: Intl.DateTimeFormatOptions): DateFormat {
  const key = `${lang}|${JSON.stringify(options)}`;
  let cached = formatters.get(key);
  if (!cached) {
    const format = dateTimeFormat(lang, options);
    cached = { format: (date) => format.format(date.toZonedDateTime('UTC').epochMilliseconds) };
    formatters.set(key, cached);
  }
  return cached;
}

const capitalize = (text: string, lang: string) =>
  text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);

/** Months counted from year 0, so that moving by months or years is plain addition. */
const monthIndex = (month: string) =>
  Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const monthFromIndex = (index: number) =>
  `${String(Math.floor(index / 12)).padStart(4, '0')}-${String((index % 12) + 1).padStart(2, '0')}`;

/** How many years the year list reaches before and after today, when `min` or `max` doesn't bound it. */
const YEAR_REACH = 100;

export type CalendarSelection = 'single' | 'range';
export type CalendarActiveEnd = '' | 'start' | 'end';

/** The state a page gives to a day: how it is styled, and how it is read. */
export interface CalendarDayState {
  /** Name of the CSS part to add to the day, or several separated by spaces. */
  part: string;
  /** What the state means, added to the accessible name of the day. */
  label?: string;
}

/**
 * @summary Picks a date or a range of dates.
 *
 * @cssproperty [--cell-size=var(--l-size-control-lg)] - Height and minimum width of a day cell, its click target. The day drawn inside is 4px smaller.
 * @cssproperty [--cell-border-radius=var(--l-radius-md)] - Corner radius of a day.
 * @cssproperty [--cell-background-color-selected=var(--l-form-control-activated-color)] - Fill of the selected day and of the ends of a range. Defaults to the accent of checkboxes, radios and switches.
 * @cssproperty [--cell-text-color-selected=var(--l-form-control-activated-content-color)] - Text on a selected day.
 * @cssproperty [--range-color=color-mix(in oklab, var(--cell-background-color-selected) 14%, transparent)] - Band behind the days inside a range.
 * @cssproperty [--mark-color=var(--cell-background-color-selected)] - Dot under a marked day.
 * @cssproperty [--mark-size=4px] - Diameter of the dot.
 *
 * @csspart day - A day, together with the parts of its built-in states below and the one `dayState` gives it.
 * @csspart day-marked - A day listed in `marks`. Its dot is `::part(day-marked)::after`.
 * @csspart day-selected - The selected day, or an end of the range. It has `day` as its only other part, so that the styles of its other states don't cover its fill. Its dot is `::part(day-selected)::after`.
 * @csspart day-in-range - A day between the two ends of the range.
 * @csspart day-today - Today.
 * @csspart day-disabled - A day that can't be picked.
 * @csspart day-outside - A day of the previous or next month, with `with-outside-days`.
 *
 * @event change - Emitted when a pick changes the value: a click on a day, or the second click of a range. Never on navigation. Bubbles. Not cancelable. Properties: `value: string`, `start: string`, `end: string` (`YYYY-MM-DD`, the same day without a range).
 * @event select - Emitted on every completed pick, after `change`, even when the day picked is already the value: lets a surrounding popover close. Bubbles. Not cancelable. Properties: `value: string`, `start: string`, `end: string`.
 * @event month-change - Emitted when the user moves to another month (buttons, keys, or a pick in the month or year view). Not when `month` is set by script. Not cancelable. Properties: `month: string` (`YYYY-MM`).
 * @event pending-change - Emitted when the first pick of a range starts it, and when `Escape` drops it. Not on the second pick, which emits `select`, nor when a script drops the range by setting `value`, `active-end` or `selection`, or by removing the calendar from the page: to show data for the first day, keep that day in your own state rather than in `value`. Not cancelable. Properties: `start: string` (`YYYY-MM-DD`, empty once dropped).
 *
 * @customElement l-calendar
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Calendar extends LuxenElement {
  static override styles = [hostStyles, visuallyHiddenStyles, styles];

  private _localize = new LocalizeController(this);

  private get _lang(): string {
    return validLang(this._localize.lang());
  }

  /** What the calendar is for, such as “Delivery date”: the accessible name of the group its buttons and its grid form. */
  @property()
  accessor label = '';

  /**
   * The selected date, `YYYY-MM-DD`. With `selection="range"`, the selected range,
   * `YYYY-MM-DD/YYYY-MM-DD`. Empty when nothing is selected. Only a completed
   * pick changes it: moving between months never does.
   */
  @property({ reflect: true })
  accessor value = '';

  /**
   * What a pick selects: `single`, one date; `range`, a start and an end, with
   * two clicks. A range may cover disabled days: only its two ends must be
   * selectable. Changing it clears a `value` written for the other mode.
   */
  @property({ reflect: true })
  accessor selection: CalendarSelection = 'single';

  private get _range(): boolean {
    return this.selection === 'range';
  }

  /**
   * With `selection="range"`, the end of the range a click sets: `start` or
   * `end`, the other end staying. A click past the other end selects that day
   * alone. Empty: two clicks pick a whole range.
   */
  @property({ attribute: 'active-end', reflect: true })
  accessor activeEnd: CalendarActiveEnd = '';

  /** A click sets one end of the range, rather than starting a new one. */
  private get _oneEnd(): boolean {
    return this._range && (this.activeEnd === 'start' || this.activeEnd === 'end');
  }

  /** The range a click on `date` gives when it sets one end. */
  private _withEnd(date: string): [string, string] {
    const range = parseRange(this.value);
    if (!range) return [date, date];
    const [start, end] = range;
    if (this.activeEnd === 'start') return date <= end ? [date, end] : [date, date];
    return date >= start ? [start, date] : [date, date];
  }

  /**
   * The month in view, `YYYY-MM`. Set it to move the view; read it to know
   * what the user is looking at. When empty, the calendar opens on the month of
   * `value` (its end, for a range), or on the current month, or on the closest
   * one that `min` and `max` allow.
   */
  @property({ reflect: true })
  accessor month = '';

  /** Earliest date that can be picked, `YYYY-MM-DD`. */
  @property()
  accessor min = '';

  /** Latest date that can be picked, `YYYY-MM-DD`. */
  @property()
  accessor max = '';

  /** Adds a column of ISO week numbers before the days. */
  @property({ attribute: 'with-week-numbers', type: Boolean, reflect: true })
  accessor withWeekNumbers = false;

  /**
   * Shows the days of the previous and next months that share a week with this
   * one, dimmed. A click on one picks it and moves the view to its month.
   */
  @property({ attribute: 'with-outside-days', type: Boolean, reflect: true })
  accessor withOutsideDays = false;

  /** Disables the days before today; today stays selectable. With `min`, the later bound wins. */
  @property({ attribute: 'disable-past', type: Boolean })
  accessor disablePast = false;

  /** Disables the days after today; today stays selectable. With `max`, the earlier bound wins. */
  @property({ attribute: 'disable-future', type: Boolean })
  accessor disableFuture = false;

  /**
   * Dates that carry a dot, as `YYYY-MM-DD` strings. The attribute takes them
   * separated by spaces or commas. Assign a new array to update the marks.
   */
  @property({
    converter: {
      fromAttribute: (value: string | null) => (value ?? '').split(/[\s,]+/).filter(Boolean),
      toAttribute: (value: string[]) => value.join(' '),
    },
  })
  accessor marks: string[] = [];

  /** What a mark means, added to the accessible name of a marked day. Defaults to a localized "Marked". */
  @property({ attribute: 'mark-label' })
  accessor markLabel = '';

  /**
   * Returns `true` for a date that cannot be picked. Receives the date as
   * `YYYY-MM-DD`. Assign a new function when its answers change, so the
   * calendar draws them again.
   */
  @property({ attribute: false })
  accessor isDateDisabled: ((date: string) => boolean) | undefined = undefined;

  /**
   * Gives a day a state of your own. Receives the date as `YYYY-MM-DD` and
   * returns `{ part, label }`, or nothing for a plain day: `part` names a CSS
   * part to style the day by, `label` is added to its accessible name. A
   * selected day keeps the label but not the part, so that the styles of the
   * state don't cover its fill.
   * Assign a new function when its answers change, so the calendar draws them
   * again.
   */
  @property({ attribute: false })
  accessor dayState: ((date: string) => CalendarDayState | null | undefined) | undefined =
    undefined;

  @state() private accessor _view: View = 'days';
  /** The date that holds the grid's tab stop. */
  @state() private accessor _focus = '';
  /** Month index (in the month chooser) or year (in the year chooser) that holds the tab stop. */
  @state() private accessor _cursor = 0;
  /** First click of a range, waiting for the second. */
  @state() private accessor _pending = '';
  /** Day under the pointer or the keyboard while a range is pending. */
  @state() private accessor _hover = '';

  private _markSet = new Set<string>();

  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('marks')) this._markSet = new Set(this.marks);
    // A value set by script, or a click that now sets one end: the range half picked is over.
    if (changed.has('value') || (changed.has('activeEnd') && this._oneEnd)) this._cancelPending();
    if (changed.has('selection') && changed.get('selection') !== undefined) {
      this._cancelPending();
      // A value of the other mode reads as nothing: drop it rather than keep it hidden.
      const fits = this._range ? parseRange(this.value) !== null : isDate(this.value);
      if (!fits) this.value = '';
    }

    if (!isMonth(this.month)) this.month = monthOf(this._anchor());
    if (
      !this._focus ||
      monthOf(this._focus) !== this.month ||
      (changed.has('value') && this._isAwayFromValue())
    ) {
      this._focus = this._focusIn(this.month);
    }
  }

  /** The template is being drawn. `isUpdatePending` can't tell: Lit resets it before it renders. */
  private _rendering = false;

  protected override update(changed: PropertyValues<this>) {
    this._rendering = true;
    this._drawnMonth = this.month;
    try {
      super.update(changed);
    } finally {
      this._rendering = false;
    }
  }

  /** The month on screen, while `month` may already be the next one. */
  private _drawnMonth = '';
  /** The user turned to another month from the days: the grid slides. */
  private _turned = false;
  private _turnedAt = -Infinity;
  private _slide: ViewTransition | null = null;

  /**
   * Slides the days to the month the user turns to. The former month has to stay
   * on screen while the next one comes in: a view transition keeps its picture,
   * and draws this update itself. Where the browser has none, the month changes
   * at once.
   */
  protected override scheduleUpdate(): void | Promise<unknown> {
    const turned = this._turned && this._drawnMonth !== this.month;
    this._turned = false;
    if (!turned) return super.scheduleUpdate();

    const now = performance.now();
    const chained = now - this._turnedAt < CHAINED_TURN;
    this._turnedAt = now;
    this._slide?.skipTransition();

    const scope = this.renderRoot.querySelector<TransitionScope>('.calendar');
    if (
      chained ||
      !scope?.startViewTransition ||
      // A hidden page draws no frame, which the transition waits for.
      document.hidden ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return super.scheduleUpdate();
    }

    scope.dataset.turn = this.month > this._drawnMonth ? 'next' : 'previous';
    const slide = scope.startViewTransition(() => super.scheduleUpdate() as void | Promise<void>);
    this._slide = slide;
    // Cut short, or impossible (the calendar is not displayed): the month still changes.
    slide.ready.catch(() => {});
    const end = () => {
      if (this._slide !== slide) return;
      this._slide = null;
      delete scope.dataset.turn;
    };
    slide.finished.then(end, end);
    return slide.updateCallbackDone;
  }

  private _cancelPending() {
    this._pending = '';
    this._hover = '';
  }

  /** The ends of the value, the last first, or its single date. */
  private _valueDates(): string[] {
    const dates = this._range ? (parseRange(this.value)?.reverse() ?? []) : [this.value];
    return dates.filter((date) => isDate(date));
  }

  /**
   * The value shows in the month in view, but the tab stop is on another day:
   * a script set it. The day a user is on keeps the tab stop, as does the end
   * they just picked.
   */
  private _isAwayFromValue(): boolean {
    if (this.renderRoot.querySelector('table')?.matches(':focus-within')) return false;
    const dates = this._valueDates();
    return !dates.includes(this._focus) && dates.some((date) => monthOf(date) === this.month);
  }

  /** The date the calendar opens on: the selection, or the day closest to today that can be picked. */
  private _anchor(): string {
    return this._valueDates()[0] ?? clamp(today(), this._lo, this._hi);
  }

  /** Where the tab stop lands in a month: the selection, today, the same day number, or the 1st. */
  private _focusIn(month: string): string {
    const inMonth = [...this._valueDates(), today()].find((date) => monthOf(date) === month);
    if (inMonth) return inMonth;
    const day = this._focus ? Math.min(Number(this._focus.slice(8)), daysInMonth(month)) : 1;
    const date = `${month}-${String(day).padStart(2, '0')}`;
    const allowed = clamp(date, this._lo, this._hi);
    return monthOf(allowed) === month ? allowed : date;
  }

  /** Timer that draws the calendar again when the day changes. */
  private _midnight: ReturnType<typeof setTimeout> | undefined;

  override connectedCallback() {
    super.connectedCallback();
    this._refreshToday();
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._midnight);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    this._cancelPending();
  }

  /** The day may have changed while the calendar was out of the page, or the computer asleep: timers stop then. */
  private _refreshToday() {
    this.requestUpdate();
    this._scheduleMidnight();
  }

  private _onVisibilityChange = () => {
    if (document.visibilityState === 'visible') this._refreshToday();
  };

  /** Today's ring and the bounds of `disable-past` and `disable-future` move to the new day at local midnight. */
  private _scheduleMidnight() {
    clearTimeout(this._midnight);
    const now = Temporal.Now.zonedDateTimeISO();
    const next = now.toPlainDate().add({ days: 1 }).toZonedDateTime(now.timeZoneId);
    this._midnight = setTimeout(
      () => this._refreshToday(),
      next.epochMilliseconds - now.epochMilliseconds,
    );
  }

  // ─── state helpers ───────────────────────────────────────────────

  /** The earliest date that can be picked: `min`, or today with `disable-past`, whichever is later. */
  private get _lo(): string {
    const min = isDate(this.min) ? this.min : '';
    if (!this.disablePast) return min;
    const now = today();
    return min > now ? min : now;
  }

  /** The latest date that can be picked: `max`, or today with `disable-future`, whichever is earlier. */
  private get _hi(): string {
    const max = isDate(this.max) ? this.max : '';
    if (!this.disableFuture) return max;
    const now = today();
    return max && max < now ? max : now;
  }

  private _isDisabled(date: string): boolean {
    const lo = this._lo;
    const hi = this._hi;
    if (lo && date < lo) return true;
    if (hi && date > hi) return true;
    return this.isDateDisabled?.(date) ?? false;
  }

  private _isRtl(): boolean {
    return this.matches(':dir(rtl)');
  }

  private _goToMonth(month: string) {
    if (month === this.month) return;
    // Not from the month or year chooser: the days replace it, they don't follow a month.
    this._turned = !this.renderRoot.querySelector('.chooser');
    this.month = month;
    this.dispatchEvent(new CalendarMonthChangeEvent(month));
  }

  /** Moves focus into the grid, onto the day that takes Tab: the selected day or today when in view. */
  override focus(options?: FocusOptions) {
    void this._focusGrid(options);
  }

  private async _focusGrid(options?: FocusOptions) {
    const before = focusedElement();
    await this.updateComplete;
    const table = this.renderRoot.querySelector('table');
    // The month takes a frame or two to come in: leave the focus where the user has
    // moved it since. A render that removed the focused cell leaves it nowhere.
    const now = focusedElement();
    if (now && now !== before && !table?.contains(now)) return;
    table?.querySelector<HTMLElement>('[tabindex="0"]')?.focus(options);
  }

  private get _minMonth() {
    const lo = this._lo;
    return lo ? monthIndex(lo) : -Infinity;
  }

  private get _maxMonth() {
    const hi = this._hi;
    return hi ? monthIndex(hi) : Infinity;
  }

  // ─── picking ─────────────────────────────────────────────────────

  private _pickDay(date: string) {
    // A day of the previous or next month: the view moves to it, and focus follows.
    if (monthOf(date) !== this.month) {
      if (this._isDisabled(date)) return;
      this._goToMonth(monthOf(date));
      void this._focusGrid();
    }
    this._focus = date;
    if (this._isDisabled(date)) return;

    if (!this._range) {
      this._commit(date);
      return;
    }
    if (this._oneEnd) {
      this._commit(this._withEnd(date).join('/'));
      return;
    }
    if (!this._pending) {
      this._pending = date;
      this._hover = date;
      this.dispatchEvent(new CalendarPendingChangeEvent(date));
      return;
    }
    const [start, end] = this._pending <= date ? [this._pending, date] : [date, this._pending];
    this._cancelPending();
    this._commit(`${start}/${end}`);
  }

  private _commit(value: string) {
    if (value !== this.value) {
      this.value = value;
      this.dispatchEvent(new CalendarChangeEvent(value));
    }
    this.dispatchEvent(new CalendarSelectEvent(value));
  }

  private _pickMonth(index: number) {
    if (index < this._minMonth || index > this._maxMonth) return;
    this._view = 'days';
    this._goToMonth(monthFromIndex(index));
    void this._focusGrid();
  }

  /** A year returns to the days, on the same month of that year. */
  private _pickYear(year: number) {
    const [lo, hi] = this._yearBounds();
    if (year < lo || year > hi) return;
    this._view = 'days';
    const index = year * 12 + (monthIndex(this.month) % 12);
    this._goToMonth(monthFromIndex(Math.min(Math.max(index, this._minMonth), this._maxMonth)));
    void this._focusGrid();
  }

  // ─── header ──────────────────────────────────────────────────────

  /** The year the year button shows while a chooser is open: the month chooser's arrows change it. */
  @state() private accessor _page = 0;

  /** The years the year list offers: from `min` to `max`, or 100 years each way. */
  private _yearBounds(): [number, number] {
    const now = Number(today().slice(0, 4));
    const lo = Number.isFinite(this._minMonth)
      ? Math.floor(this._minMonth / 12)
      : Math.min(now, this._page) - YEAR_REACH;
    const hi = Number.isFinite(this._maxMonth)
      ? Math.floor(this._maxMonth / 12)
      : Math.max(now, this._page) + YEAR_REACH;
    return [lo, hi];
  }

  /** Opens a chooser in place of the days, or closes it when it is already open. */
  private _toggle(view: 'months' | 'years') {
    if (this._view === view) {
      this._view = 'days';
      return;
    }
    const index = monthIndex(this.month);
    if (this._view === 'days') this._page = Math.floor(index / 12);
    if (view === 'months') {
      const month = this._page * 12 + (index % 12);
      this._cursor = Math.min(Math.max(month, this._minMonth), this._maxMonth);
      // The month in view may be out of the limits: show the year of the tab stop.
      this._page = Math.floor(this._cursor / 12);
    } else {
      const [lo, hi] = this._yearBounds();
      this._cursor = Math.min(Math.max(this._page, lo), hi);
    }
    this._view = view;
  }

  /** The arrows step a month over the days, a year over the month chooser. */
  private _step(direction: -1 | 1) {
    if (!this._canStep(direction)) return;
    if (this._view === 'days') {
      // From a month out of the limits, straight to the closest one that has days to pick.
      const index = monthIndex(this.month) + direction;
      this._goToMonth(monthFromIndex(Math.min(Math.max(index, this._minMonth), this._maxMonth)));
    } else {
      this._page += direction;
      this._cursor = Math.min(
        Math.max(this._cursor + direction * 12, this._minMonth),
        this._maxMonth,
      );
    }
  }

  private _canStep(direction: -1 | 1): boolean {
    if (this._view === 'years') return false;
    const [lo, hi] =
      this._view === 'days'
        ? [monthIndex(this.month), monthIndex(this.month)]
        : [this._page * 12, this._page * 12 + 11];
    return direction < 0 ? lo > this._minMonth : hi < this._maxMonth;
  }

  /** The grid previews the range under the pointer or the keyboard: a pending range, or one end to set. */
  private get _previewing(): boolean {
    return Boolean(this._pending) || this._oneEnd;
  }

  // ─── keyboard ────────────────────────────────────────────────────

  private _onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    if (this._pending) {
      this._cancelPending();
      this.dispatchEvent(new CalendarPendingChangeEvent(''));
    } else if (this._view !== 'days') {
      const inGrid = event.composedPath().some((node) => node instanceof HTMLTableElement);
      this._view = 'days';
      if (inGrid) void this._focusGrid();
    } else {
      return;
    }
    // Handled: keep a surrounding popover or dialog from closing as well.
    event.preventDefault();
    event.stopPropagation();
  };

  /** The cell that has focus takes the tab stop, even when a screen reader or a press moved focus there. */
  private _syncTabStop = (event: Event) => {
    const cell = (event.target as Element).closest('td');
    if (cell?.dataset.date) this._focus = cell.dataset.date;
    if (cell?.dataset.item) this._cursor = Number(cell.dataset.item);
  };

  /** Where the pointer last was over the grid, from its corner. */
  private _pointerAt = '';

  private _placeOf(event: PointerEvent): string {
    const grid = (event.currentTarget as Element).closest('table')!.getBoundingClientRect();
    return `${event.clientX - grid.x},${event.clientY - grid.y}`;
  }

  private _onPointermove = (event: PointerEvent) => {
    this._pointerAt = this._placeOf(event);
  };

  /**
   * The days leave the pointer while they slide, then come back under it: it
   * enters and leaves them without moving, which says nothing of what the user
   * points at. A scroll does: the grid moves under the pointer.
   */
  private _isStill(event: PointerEvent): boolean {
    return this._pointerAt === this._placeOf(event);
  }

  private _onDayEnter(event: PointerEvent, date: string) {
    if (this._isStill(event)) return;
    this._pointerAt = this._placeOf(event);
    if (this._previewing) this._hover = date;
  }

  private _onPointerleave = (event: PointerEvent) => {
    if (this._slide && this._isStill(event)) return;
    this._pointerAt = '';
    this._endPreview();
  };

  /** The preview ends with the pointer or the focus that drew it. */
  private _endPreview = () => {
    this._hover = '';
  };

  private _onGridFocusout = (event: FocusEvent) => {
    // A render that removes the focused cell also takes focus out: `_focusGrid` puts it back.
    if (this._rendering) return;
    // The user switched to another window: the cell stays the active element, and gets focus back.
    if (this.shadowRoot?.activeElement === event.target) return;
    const table = event.currentTarget as HTMLElement;
    if (!table.contains(event.relatedTarget as Node | null)) this._endPreview();
  };

  private _onGridKeydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    // While a month slides in, the focus is still on the day the last key left.
    if (!this.isUpdatePending) this._syncTabStop(event);
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // One press, one pick: a key held down would pick both ends of a range.
      if (event.repeat) return;
      if (this._view === 'days') this._pickDay(this._focus);
      else if (this._view === 'months') this._pickMonth(this._cursor);
      else this._pickYear(this._cursor);
      return;
    }
    const handled =
      this._view === 'days'
        ? this._moveDay(event)
        : this._moveCursor(event, this._view === 'months');
    if (!handled) return;
    event.preventDefault();
    void this._focusGrid();
  };

  private _moveDay(event: KeyboardEvent): boolean {
    const rtl = this._isRtl();
    const date = this._focus;
    const first = firstDayOfWeek(this._lang);
    const column = (weekday(date) - first + 7) % 7;
    let next: string;
    switch (event.key) {
      case 'ArrowLeft':
        next = addDays(date, rtl ? 1 : -1);
        break;
      case 'ArrowRight':
        next = addDays(date, rtl ? -1 : 1);
        break;
      case 'ArrowUp':
        next = addDays(date, -7);
        break;
      case 'ArrowDown':
        next = addDays(date, 7);
        break;
      case 'Home':
        next = addDays(date, -column);
        break;
      case 'End':
        next = addDays(date, 6 - column);
        break;
      case 'PageUp':
        next = addMonths(date, event.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = addMonths(date, event.shiftKey ? 12 : 1);
        break;
      default:
        return false;
    }
    next = clamp(next, this._lo, this._hi);
    this._focus = next;
    if (this._previewing) this._hover = next;
    this._goToMonth(monthOf(next));
    return true;
  }

  /** Arrow keys in the month and year choosers: 3 columns. */
  private _moveCursor(event: KeyboardEvent, months: boolean): boolean {
    const rtl = this._isRtl();
    const pageSize = 12;
    const [firstYear, lastYear] = this._yearBounds();
    const start = months ? this._page * 12 : firstYear;
    const offset = this._cursor - start;
    let delta: number;
    switch (event.key) {
      case 'ArrowLeft':
        delta = rtl ? 1 : -1;
        break;
      case 'ArrowRight':
        delta = rtl ? -1 : 1;
        break;
      case 'ArrowUp':
        delta = -3;
        break;
      case 'ArrowDown':
        delta = 3;
        break;
      case 'Home':
        delta = -(offset % 3);
        break;
      case 'End':
        delta = 2 - (offset % 3);
        break;
      case 'PageUp':
        delta = -pageSize;
        break;
      case 'PageDown':
        delta = pageSize;
        break;
      default:
        return false;
    }
    const lo = months ? this._minMonth : firstYear;
    const hi = months ? this._maxMonth : lastYear;
    const cursor = Math.min(Math.max(this._cursor + delta, lo), hi);
    this._cursor = cursor;
    if (months) this._page = Math.floor(cursor / 12);
    return true;
  }

  override updated(changed: Map<string, unknown>) {
    // The year list opens with the year in view in the middle of its box.
    if (changed.has('_view') && this._view === 'years') {
      const list = this.renderRoot.querySelector<HTMLElement>('.years');
      const cell = list?.querySelector<HTMLElement>('[tabindex="0"]');
      if (!list || !cell) return;
      const box = list.getBoundingClientRect();
      const item = cell.getBoundingClientRect();
      list.scrollTop += item.top - box.top - (box.height - item.height) / 2;
    }
  }

  // ─── render ──────────────────────────────────────────────────────

  private _heading(lang: string): string {
    if (this._view === 'days') {
      const label = formatter(lang, { month: 'long', year: 'numeric' }).format(
        Temporal.PlainDate.from(`${this.month}-01`),
      );
      return capitalize(label, lang);
    }
    if (this._view === 'months') return this._yearLabel(this._page, lang);
    return capitalize(this._localize.term('chooseYear'), lang);
  }

  private _yearLabel(year: number, lang: string): string {
    return formatter(lang, { year: 'numeric' }).format(firstOfMonth(year, 1));
  }

  /** Whether the language writes the year before the month ("2026년 12월"). */
  private _yearFirst(lang: string): boolean {
    const parts = dateTimeFormat(lang, { month: 'long', year: 'numeric' }).formatToParts(0);
    const at = (type: string) => parts.findIndex((part) => part.type === type);
    return at('year') < at('month');
  }

  private _renderTitle(view: 'months' | 'years', label: string, action: string): TemplateResult {
    return html`
      <button
        type="button"
        class="title title-${view}"
        aria-label=${`${label}, ${action}`}
        aria-expanded=${String(this._view === view)}
        @click=${() => this._toggle(view)}
      >
        <span class="title-label">${label}</span>
        <span
          class="chevron"
          aria-hidden="true"
        ></span>
      </button>
    `;
  }

  override render() {
    const lang = this._lang;
    const term = this._localize;
    const heading = this._heading(lang);
    const days = this._view === 'days';
    const labels = days
      ? [term.term('previousMonth'), term.term('nextMonth')]
      : [term.term('previousYear'), term.term('nextYear')];
    const shown = Temporal.PlainDate.from(`${this.month}-01`);
    const monthButton = this._renderTitle(
      'months',
      capitalize(formatter(lang, { month: 'long' }).format(shown), lang),
      term.term('chooseMonth'),
    );
    const yearButton = this._renderTitle(
      'years',
      this._yearLabel(days ? shown.year : this._page, lang),
      term.term('chooseYear'),
    );
    // Over the year list the arrows have nothing to step: it scrolls instead.
    const arrows = this._view !== 'years';

    return html`
      <div
        class="calendar"
        role=${this.label ? 'group' : nothing}
        aria-label=${this.label || nothing}
        @keydown=${this._onKeydown}
      >
        <div class="header">
          <button
            type="button"
            class="nav prev"
            ?data-hidden=${!arrows}
            aria-label=${labels[0]}
            aria-disabled=${this._canStep(-1) ? nothing : 'true'}
            @click=${() => this._step(-1)}
          ></button>
          <div class="titles">
            ${this._yearFirst(lang) ? [yearButton, monthButton] : [monthButton, yearButton]}
          </div>
          <button
            type="button"
            class="nav next"
            ?data-hidden=${!arrows}
            aria-label=${labels[1]}
            aria-disabled=${this._canStep(1) ? nothing : 'true'}
            @click=${() => this._step(1)}
          ></button>
        </div>
        <div
          class=${cls('visually-hidden')}
          aria-live="polite"
        >
          ${heading}${this._prompt()}
        </div>
        ${this._view === 'days' ? this._renderDays(lang) : this._renderZoomed(lang)}
      </div>
    `;
  }

  /** What the next click picks, read after the month: the end of a pending range, or the end to set. */
  private _prompt() {
    if (this._pending || (this._oneEnd && this.activeEnd === 'end')) {
      return html`. ${this._localize.term('chooseEndDate')}`;
    }
    return this._oneEnd ? html`. ${this._localize.term('chooseStartDate')}` : nothing;
  }

  private _renderDays(lang: string): TemplateResult {
    const first = firstDayOfWeek(lang);
    const short = formatter(lang, { weekday: 'short' });
    const long = formatter(lang, { weekday: 'long' });
    // 2023-01-01 was a Sunday.
    const sunday = Temporal.PlainDate.from('2023-01-01');
    const weekdays = Array.from({ length: 7 }, (_, i) => sunday.add({ days: (first + i) % 7 }));

    const monthStart = `${this.month}-01`;
    const lead = (weekday(monthStart) - first + 7) % 7;
    // Always six weeks, the most a month spans: the height stays the same from
    // one month to the next, so a popover holding the calendar doesn't jump.
    const weeks = Array.from({ length: 6 }, (_week, w) =>
      Array.from({ length: 7 }, (_day, i) => addDays(monthStart, w * 7 + i - lead)),
    );

    // The weeks that show at least one day, and so carry a week number.
    const numbered = this.withOutsideDays
      ? weeks
      : weeks.filter((week) => week.some((date) => monthOf(date) === this.month));

    // What the grid paints: the pending range preview, the range a click on
    // the hovered day would give, or the value. What it marks selected: the
    // pending day, or the value.
    let [selLo, selHi] = ['', ''];
    if (this._range) [selLo, selHi] = parseRange(this.value) ?? ['', ''];
    else if (isDate(this.value)) selLo = selHi = this.value;
    let [lo, hi] = [selLo, selHi];
    if (this._pending) {
      const end = this._hover || this._pending;
      [lo, hi] = this._pending <= end ? [this._pending, end] : [end, this._pending];
    } else if (this._oneEnd && this._hover && !this._isDisabled(this._hover)) {
      [lo, hi] = this._withEnd(this._hover);
    }

    const now = today();
    const dayName = formatter(lang, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const dayNumber = formatter(lang, { day: 'numeric' });
    const markLabel = this.markLabel || this._localize.term('marked');

    return html`
      <table
        role="grid"
        aria-label=${this._heading(lang)}
        aria-multiselectable=${this._range ? 'true' : nothing}
        @keydown=${this._onGridKeydown}
        @focusin=${this._syncTabStop}
        @focusout=${this._onGridFocusout}
        @pointermove=${this._onPointermove}
        @pointerleave=${this._onPointerleave}
      >
        <thead>
          <tr>
            ${
              this.withWeekNumbers
                ? html`
                    <th
                      scope="col"
                      class="week"
                      aria-label=${this._localize.term('week')}
                    >
                      ${this._localize.term('weekAbbr')}
                    </th>
                  `
                : nothing
            }
            ${weekdays.map(
              (day) => html`
                <th
                  scope="col"
                  aria-label=${long.format(day)}
                >
                  ${short.format(day)}
                </th>
              `,
            )}
          </tr>
        </thead>
        <tbody>
          ${weeks.map(
            (week) => html`
              <tr>
                ${this.withWeekNumbers ? this._renderWeekNumber(week, numbered) : nothing}
                ${week.map((date) => {
                  if (!this.withOutsideDays && monthOf(date) !== this.month) {
                    return html`<td role="gridcell"></td>`;
                  }
                  const disabled = this._isDisabled(date);
                  const marked = this._markSet.has(date);
                  const inBand = Boolean(lo) && date >= lo && date <= hi;
                  const end = inBand && (date === lo || date === hi);
                  const outside = monthOf(date) !== this.month;
                  const state = this.dayState?.(date);
                  // A page's own rules outrank the ones in here: without the parts of
                  // its other states, they can't paint over the fill of a selected day.
                  const parts = [
                    'day',
                    ...(end
                      ? ['day-selected']
                      : [
                          marked && 'day-marked',
                          inBand && 'day-in-range',
                          date === now && 'day-today',
                          disabled && 'day-disabled',
                          outside && 'day-outside',
                          state?.part,
                        ]),
                  ];
                  const selected = this._pending
                    ? date === this._pending
                    : Boolean(selLo) && date >= selLo && date <= selHi;
                  const time = Temporal.PlainDate.from(date);
                  return html`
                    <td
                      role="gridcell"
                      tabindex=${date === this._focus ? 0 : -1}
                      aria-selected=${selected ? 'true' : 'false'}
                      aria-current=${date === now ? 'date' : nothing}
                      aria-disabled=${disabled ? 'true' : nothing}
                      aria-label=${[dayName.format(time), marked && markLabel, state?.label]
                        .filter(Boolean)
                        .join(', ')}
                      data-date=${date}
                      ?data-band=${inBand && lo !== hi}
                      ?data-start=${inBand && date === lo && lo !== hi}
                      ?data-end=${inBand && date === hi && lo !== hi}
                      ?data-outside=${outside}
                      @click=${() => this._pickDay(date)}
                      @pointerenter=${(event: PointerEvent) => this._onDayEnter(event, date)}
                    >
                      <span
                        class="day"
                        part=${parts.filter(Boolean).join(' ')}
                        ?data-selected=${end}
                        ?data-today=${date === now}
                        ?data-mark=${marked}
                      >
                        <span class="number">${dayNumber.format(time)}</span>
                      </span>
                    </td>
                  `;
                })}
              </tr>
            `,
          )}
        </tbody>
      </table>
    `;
  }

  /** The ISO week of a row is the week of its Thursday, whatever day the row starts on. */
  private _renderWeekNumber(week: string[], numbered: string[][]): TemplateResult {
    // A row that shows no day has no number.
    const index = numbered.indexOf(week);
    if (index === -1) {
      return html`<td
        role="gridcell"
        class="week"
      ></td>`;
    }
    const thursday = week.find((date) => weekday(date) === 4)!;
    const number = Temporal.PlainDate.from(thursday).weekOfYear ?? 0;
    return html`
      <th
        scope="row"
        class="week"
        aria-label=${this._localize.term('weekNumber', number)}
      >
        <span
          class="week-number"
          ?data-first=${index === 0}
          ?data-last=${index === numbered.length - 1}
        >
          ${number}
        </span>
      </th>
    `;
  }

  /** The month or year chooser, in place of the days and as tall as them. */
  private _renderZoomed(lang: string): TemplateResult {
    const months = this._view === 'months';
    const now = today();
    const [firstYear, lastYear] = this._yearBounds();
    const items = months
      ? Array.from({ length: 12 }, (_, i) => this._page * 12 + i)
      : Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
    const rows = Array.from({ length: Math.ceil(items.length / 3) }, (_, i) =>
      items.slice(i * 3, i * 3 + 3),
    );
    const short = formatter(lang, { month: 'short' });
    const long = formatter(lang, { month: 'long', year: 'numeric' });
    const viewMonth = monthIndex(this.month);

    return html`
      <div class=${months ? 'chooser' : 'chooser years'}>
        <table
          role="grid"
          class="zoomed"
          aria-label=${this._heading(lang)}
          @keydown=${this._onGridKeydown}
          @focusin=${this._syncTabStop}
        >
          <tbody>
            ${rows.map(
              (row) => html`
                <tr>
                  ${row.map((item) => {
                    const time = months
                      ? firstOfMonth(Math.floor(item / 12), (item % 12) + 1)
                      : firstOfMonth(item, 1);
                    const disabled = months && (item < this._minMonth || item > this._maxMonth);
                    const selected = months
                      ? item === viewMonth
                      : item === Math.floor(viewMonth / 12);
                    const current = months
                      ? item === monthIndex(now)
                      : item === Number(now.slice(0, 4));
                    return html`
                      <td
                        role="gridcell"
                        tabindex=${item === this._cursor ? 0 : -1}
                        aria-selected=${selected ? 'true' : 'false'}
                        aria-current=${current ? 'date' : nothing}
                        aria-disabled=${disabled ? 'true' : nothing}
                        data-item=${item}
                        aria-label=${months ? capitalize(long.format(time), lang) : nothing}
                        @click=${() => (months ? this._pickMonth(item) : this._pickYear(item))}
                      >
                        <span
                          class="day"
                          ?data-selected=${selected}
                          ?data-today=${current}
                        >
                          <span class="number"
                            >${months ? capitalize(short.format(time), lang) : this._yearLabel(item, lang)}</span
                          >
                        </span>
                      </td>
                    `;
                  })}
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }
}

// Types `addEventListener('change', …)` as `CalendarChangeEvent` on this element
// (the global event map can't be augmented for the colliding name `change`).
// See the SegmentedControl interface in segmented-control.ts for the full rationale and the gotchas.
export interface Calendar {
  addEventListener<K extends keyof CalendarEventMap>(
    type: K,
    listener: (this: Calendar, ev: CalendarEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof CalendarEventMap>(
    type: K,
    listener: (this: Calendar, ev: CalendarEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
