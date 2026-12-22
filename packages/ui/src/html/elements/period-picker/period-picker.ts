import { html, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit';
import { html as staticHtml } from 'lit/static-html.js';
import { live } from 'lit/directives/live.js';
import { property, state } from 'lit/decorators.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import type { Placement } from '../../shared/placement.js';
import { LocalizeController } from '../../shared/localize.js';
import { FormLabelsController } from '../../shared/controllers/form-labels.js';
import { cls, uniqueId } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import pickerCoreStyles from '../../shared/styles/picker-core.styles.js';
import rawStyles from './period-picker.css?inline';
import {
  capitalize,
  compare,
  dateFormat,
  firstOfMonth,
  parseISO,
  rangeISO,
  today,
  toEpoch,
  type Day,
} from './dates.js';
import {
  calendarFrame,
  comparisonPeriod,
  formatDayRange,
  formatPeriod,
  formatValue,
  parsePeriod,
  resolveDays,
  type CalendarUnit,
  type ComparisonMode,
  type ComparisonPeriod,
  type Period,
} from './period.js';
import { PeriodChangeEvent, type PeriodPick } from './events.js';
import '../calendar/index.js';
import '../popover/index.js';
import type { Popover } from '../popover/popover.js';
import type { CalendarMonthChangeEvent, CalendarSelectEvent } from '../calendar/events.js';
export { PeriodChangeEvent, type PeriodPick } from './events.js';
export {
  comparisonPeriod,
  formatPeriod,
  parsePeriod,
  resolvePeriod,
  type ComparisonMode,
  type ComparisonPeriod,
  type Period,
  type ResolveOptions,
  type ResolvedPeriod,
} from './period.js';

const styles = unsafeCSS(rawStyles);

type View = 'year' | 'years' | 'rolling' | 'days';
/** The tabs: calendar periods (the year grid and the year list), rolling periods, exact dates. */
type Tab = 'calendar' | 'rolling' | 'days';
const TABS: Tab[] = ['calendar', 'rolling', 'days'];
/** An end of the range the Exact dates tab builds. */
type RangeEnd = 'start' | 'end';

interface PeriodPickerEventMap {
  change: PeriodChangeEvent;
}

/** What `valueFormatter` receives: the value, the days it analyses, and the name the picker gives it. */
export interface PeriodLabelInput extends PeriodPick {
  /** The picker's own name for the value, in `lang`: `Q4 2026`, `Last 30 days`… */
  text: string;
  /** The language the picker writes in. */
  lang: string;
}

/** A cell of the year grid: the year, half-years, quarters and months. */
interface PeriodCell {
  kind: CalendarUnit;
  index: number;
  /** Logical row (0–3) and column (0 year, 1 half, 2 quarter, 3–5 months). */
  row: number;
  col: number;
}

/**
 * The year grid, in DOM order: the first row starts with the year, which spans
 * the four rows; each row then has its half-year (every other row) and quarter.
 */
const PERIOD_ROWS: PeriodCell[][] = [0, 1, 2, 3].map((q) => {
  const row: PeriodCell[] = [];
  if (q === 0) row.push({ kind: 'year', index: 0, row: q, col: 0 });
  if (q % 2 === 0) row.push({ kind: 'half', index: q / 2, row: q, col: 1 });
  row.push({ kind: 'quarter', index: q, row: q, col: 2 });
  for (let i = 0; i < 3; i++) row.push({ kind: 'month', index: q * 3 + i, row: q, col: 3 + i });
  return row;
});

/** The cell at a logical position: the year covers column 0, a half-year two rows of column 1. */
function cellAt(row: number, col: number): PeriodCell {
  if (col === 0) return { kind: 'year', index: 0, row, col };
  if (col === 1) return { kind: 'half', index: Math.floor(row / 2), row, col };
  if (col === 2) return { kind: 'quarter', index: row, row, col };
  return { kind: 'month', index: row * 3 + col - 3, row, col };
}

const YEAR_COLUMNS = 4;
/** How many years the year list reaches back, when `min` doesn't bound it. */
const YEAR_REACH = 100;
/** How many years PageUp and PageDown move in the year list. */
const YEAR_PAGE = 12;

/** The control sizes, from the `--l-size-control-*` tokens. */
export type PeriodPickerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * The control a dashboard uses to choose the period it analyses: a field that
 * names the period, opening a panel to pick a month, a quarter, a half-year, a
 * year, a rolling period or a custom range. A completed pick closes the panel.
 * Form-associated: with `name`, the value is submitted with its form.
 *
 * @summary A field to pick an analysis period: a month, quarter, half-year, year, rolling period or custom range.
 *
 * @event change - Emitted when the user picks a period other than the value; never when `value` is set by script, nor while a custom range waits for its end. Bubbles. Not cancelable. Properties: `value: string`, `start: string`, `end: string` (ISO 8601 days), `inProgress: boolean`.
 *
 * @slot icon - The icon at the start of the field. Default: a calendar with a range of days, `l-icon` `lucide:calendar-range`; leave the slot empty to show none.
 *
 * @csspart trigger - The field that opens the panel.
 * @csspart icon - The box holding the icon.
 * @csspart label - The name of the period in the field.
 * @csspart status - “to date”, after the name, while the period is in progress.
 * @csspart chevron - The chevron at the end of the field.
 * @csspart panel - The floating panel that holds the views.
 *
 * @cssproperty [--height=var(--l-form-control-height)] - Height of the field.
 * @cssproperty [--border-radius=var(--l-form-control-border-radius)] - Radius of the field.
 * @cssproperty [--chevron-icon=var(--l-icon-chevron-down)] - Chevron glyph as a `url()`, for this element alone.
 * @cssproperty [--width=20rem] - Width of the panel.
 * @cssproperty [--selected-color=var(--l-form-control-activated-color)] - Fill of the selected cell and of the ends of a range, in the grids and in the calendar.
 * @cssproperty [--selected-text-color=var(--l-form-control-activated-content-color)] - Text on the selected fill.
 * @cssproperty [--range-color] - Tint of the cells the selection covers, in the grids and in the calendar. Default: `--selected-color` at 22%.
 *
 * @customElement l-period-picker
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class PeriodPicker extends LuxenFormAssociatedElement {
  static override styles = [hostStyles, visuallyHiddenStyles, pickerCoreStyles, styles];

  private _localize = new LocalizeController(this);
  // A `<label for>` or an `l-form-field` names the host, not the shadow
  // field: copy the labels' text onto the field and its panel. A stopgap
  // until Reference Target is Baseline: see FormLabelsController.
  private _labels = new FormLabelsController(this);
  private readonly _titleId = uniqueId('period-picker-title');
  private readonly _id = uniqueId('period-picker');

  /**
   * The selected period: `2026-12` (month), `2026-Q4` (quarter), `2026-H2`
   * (half-year), `2026` (year), `P30D` / `P12M` (rolling, counted back from
   * the latest day), `2026-12-01/2026-12-17` (custom range).
   */
  @property()
  accessor value = '';

  /** Earliest selectable day, ISO 8601 (`2020-01-01`). Default: none. */
  @property()
  accessor min = '';

  /**
   * Latest selectable day, ISO 8601. Default: today, so the future is disabled.
   * A period still in progress, and a rolling period, end on this day.
   */
  @property()
  accessor max = '';

  /** The rolling periods the Rolling tab offers, as space-separated durations. */
  @property()
  accessor presets = 'P30D P90D P12M';

  /**
   * Accessible name of the field and its panel. Leave it empty to take the
   * name from a `<label for>` pointing at the element, a `<label>` wrapping it,
   * or the label of its `l-form-field`, else “Period” in the page's language;
   * set, it wins over them.
   */
  @property()
  accessor label = '';

  /** Text shown in the field without a value. Default: “Choose a period”, in the page's language. */
  @property()
  accessor placeholder = '';

  /** Height of the field, from the `--l-size-control-*` tokens. */
  @property({ reflect: true })
  accessor size: PeriodPickerSize = 'md';

  /** Placement of the panel against the field. */
  @property()
  accessor placement: Placement = 'bottom-start';

  /**
   * Names the value in the field and in `valueText`. Assign a function
   * `(period) => string`: it receives `value`, `start`, `end`,
   * `inProgress`, `text` (the picker's own name) and `lang`.
   */
  @property({ attribute: false })
  accessor valueFormatter: ((period: PeriodLabelInput) => string) | undefined = undefined;

  @state() private accessor _view: View = 'year';
  @state() private accessor _year = 0;
  @state() private accessor _month = 0;
  @state() private accessor _periodFocus: { row: number; col: number } = { row: 0, col: 3 };
  @state() private accessor _yearFocus = 0;
  /**
   * The range the Exact dates tab builds, one end at a time. It starts from a
   * custom range value, empty from any other: the value changes once both
   * ends are set.
   */
  @state() private accessor _draft: { start: Day | null; end: Day | null } = {
    start: null,
    end: null,
  };
  /** The end the next click in the calendar sets: its field is highlighted. */
  @state() private accessor _activeEnd: RangeEnd = 'start';
  /** Set from a press in the calendar until the focus it moves has left a field. */
  private _pressInCalendar = false;

  /** Set while the element writes `value` itself, so the view does not jump. */
  private _selecting = false;
  /** Move focus into the shown grid after the next render. */
  private _focusGridAfterUpdate = false;
  /** Move focus to the selected tab after the next render. */
  private _focusTabAfterUpdate = false;

  // --- Public API ------------------------------------------------------------

  /** First analysed day of the value, ISO 8601; empty when there is no value. */
  get start(): string {
    const r = this._resolved();
    return r ? r.start.toString() : '';
  }

  /** Last analysed day of the value, ISO 8601: the latest day for a period still in progress. */
  get end(): string {
    const r = this._resolved();
    return r ? r.end.toString() : '';
  }

  /** Whether the selected calendar period runs past the latest day (`max`, or today) and is cut there. */
  get inProgress(): boolean {
    return this._resolved()?.inProgress ?? false;
  }

  /**
   * The name of the value, as the field shows it: `December 2026`, `Q4 2026`,
   * `Last 30 days`… in the page's language, or what `valueFormatter` returns.
   */
  get valueText(): string {
    const lang = this._localize.lang();
    const text = formatPeriod(this.value, lang);
    const pick = this._pick();
    return pick && this.valueFormatter ? this.valueFormatter({ ...pick, text, lang }) : text;
  }

  /** Opens the panel. Does nothing when disabled. */
  show() {
    if (this.disabled) return;
    this._popoverEl?.show();
    void this._focusPanelOnOpen();
  }

  /** Closes the panel; focus inside it goes back to the field. */
  hide() {
    this._popoverEl?.hide();
  }

  /** Focuses the field. */
  override focus(options?: FocusOptions) {
    this._triggerEl?.focus(options);
  }

  /**
   * The period to compare the value against: `previous-year` (the same period a
   * year earlier) or `previous-period` (the one just before, of equal
   * duration). A period still in progress is compared over the same number of
   * days. Returns `{ value, start, end }`, or `null` without a value.
   */
  comparisonPeriod(mode: ComparisonMode): ComparisonPeriod | null {
    return comparisonPeriod(this.value, mode, this._options());
  }

  // --- Lifecycle -------------------------------------------------------------

  override connectedCallback() {
    super.connectedCallback();
    this._defaultFormValue = this.getAttribute('value') ?? '';
    this.addEventListener('focusout', this._onHostFocusOut);
    this.addEventListener('click', this._onHostClick);
    this.addEventListener('invalid', this._onInvalid);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('focusout', this._onHostFocusOut);
    this.removeEventListener('click', this._onHostClick);
    this.removeEventListener('invalid', this._onInvalid);
  }

  override willUpdate(changed: PropertyValues<this>) {
    // First render, or a value set by script: show the selection.
    if (!this._year || (changed.has('value') && !this._selecting)) this._showSelection();
    this._selecting = false;
  }

  override updated(changed: Map<string, unknown>) {
    if (
      changed.has('value') ||
      changed.has('required') ||
      changed.has('min') ||
      changed.has('max') ||
      changed.has('name')
    ) {
      this._syncFormValue(this._resolved() ? this.value : '');
      this._updateValidity();
    }
    // The year list opens with the year in view in the middle of its box.
    if (changed.has('_view') && this._view === 'years') {
      const list = this.shadowRoot?.querySelector<HTMLElement>('.years');
      const cell = list?.querySelector<HTMLElement>('[tabindex="0"]');
      if (list && cell) {
        const box = list.getBoundingClientRect();
        const item = cell.getBoundingClientRect();
        list.scrollTop += item.top - box.top - (box.height - item.height) / 2;
      }
    }
    if (this._focusTabAfterUpdate) {
      this._focusTabAfterUpdate = false;
      this.shadowRoot?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
    }
    if (!this._focusGridAfterUpdate) return;
    this._focusGridAfterUpdate = false;
    this.shadowRoot?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')?.focus();
  }

  // --- Field and panel -------------------------------------------------------

  private get _triggerEl() {
    return this.shadowRoot?.querySelector<HTMLButtonElement>('.trigger') ?? null;
  }

  private get _popoverEl() {
    return this.shadowRoot?.querySelector<Popover>('.popover') ?? null;
  }

  /** The field's name: `label`, else its `<label>` elements, else “Period”. */
  private _name(): string {
    return this.label || this._labels.text || this._localize.term('period');
  }

  override get validationTarget() {
    return this._triggerEl ?? undefined;
  }

  /**
   * Once the panel is open, focus goes into it: to the selected cell or
   * duration, or to the highlighted date field.
   */
  private async _focusPanelOnOpen() {
    const popover = this._popoverEl;
    await popover?.updateComplete;
    if (!popover?.open) return;
    const root = this.shadowRoot!;
    const target =
      root.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]') ??
      root.querySelector<HTMLElement>('.duration[aria-pressed="true"]') ??
      root.querySelector<HTMLElement>('.duration') ??
      root.querySelector<HTMLElement>('.field[data-active] .date');
    target?.focus();
  }

  /** The field opens the panel on click (the popover's own toggle), and on ArrowDown or ArrowUp. */
  private _onTriggerClick = () => {
    // The popover toggles in its own listener of this click, which runs after
    // this one and after the microtasks between them: look on the next task.
    setTimeout(() => void this._focusPanelOnOpen());
  };

  private _onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    this.show();
  };

  /** Tab past the panel's last control closes it; focus going back to the field keeps it. */
  private _onPanelFocusOut = (e: FocusEvent) => {
    const next = e.relatedTarget;
    if (!(next instanceof Node)) return;
    if (this._popoverEl?.contains(next) || next === this._triggerEl) return;
    this.hide();
  };

  /** A click on its `<label>` reaches the element itself: focus the field, as for a native control. */
  private _onHostClick = (e: Event) => {
    if (e.composedPath()[0] === this) this.focus();
  };

  /** A form that refused to submit it shows the field as invalid, as `:user-invalid` does. */
  private _onInvalid = () => {
    this.hasInteracted = true;
    this.requestUpdate();
  };

  /** Focus leaving the element marks it as visited, for `:state(user-invalid)`. */
  private _onHostFocusOut = (e: Event) => {
    const next = (e as FocusEvent).relatedTarget;
    if (next instanceof Node && (next === this || this.contains(next))) return;
    if (this.hasInteracted) return;
    this.hasInteracted = true;
    this.requestUpdate();
  };

  // --- Form ------------------------------------------------------------------

  private _updateValidity() {
    if (this.required && !this._resolved()) {
      this.setValidity({ valueMissing: true }, this._localize.term('choosePeriod'));
    } else {
      this.setValidity();
    }
  }

  override formResetCallback() {
    this.value = this._defaultFormValue;
    super.formResetCallback();
  }

  override formStateRestoreCallback(state: string) {
    this.value = state;
  }

  // --- Dates -----------------------------------------------------------------

  private _options() {
    return { min: this.min, max: this.max };
  }

  private _latest(): Day {
    return parseISO(this.max) ?? today();
  }

  private _min(): Day | null {
    return parseISO(this.min);
  }

  private _period(): Period | null {
    return parsePeriod(this.value);
  }

  private _resolved() {
    const period = this._period();
    return period ? { ...resolveDays(period, this._options()), period } : null;
  }

  /** A calendar period is selectable when part of it lies between `min` and the latest day. */
  private _selectable(kind: CalendarUnit, year: number, index: number): boolean {
    const [a, b] = calendarFrame(kind, year, index);
    const min = this._min();
    return compare(a, this._latest()) <= 0 && (!min || compare(b, min) >= 0);
  }

  private _minYear(): number {
    return this._min()?.year ?? 1;
  }

  // --- View ------------------------------------------------------------------

  /**
   * Show the selection, in the tab of its kind: its year for a calendar
   * period, its month for a custom range.
   */
  private _showSelection() {
    const resolved = this._resolved();
    const kind = resolved?.period.kind;
    this._view = kind === 'range' ? 'days' : kind === 'rolling' ? 'rolling' : 'year';
    this._showYearOf(resolved?.end ?? this._latest());
    this._resetDraft();
  }

  /** The Exact dates tab starts from a custom range value, and empty from any other. */
  private _resetDraft() {
    const resolved = this._resolved();
    const range = resolved?.period.kind === 'range';
    this._draft = range ? { start: resolved.start, end: resolved.end } : { start: null, end: null };
    this._activeEnd = 'start';
  }

  private _showYearOf(day: Day) {
    this._year = day.year;
    this._month = day.month - 1;
    this._resetPeriodFocus();
  }

  private _tab(): Tab {
    return this._view === 'rolling' ? 'rolling' : this._view === 'days' ? 'days' : 'calendar';
  }

  /**
   * Open a tab. The Calendar tab opens on the selection; Exact dates on its
   * range, empty for any other value; both else on the latest day.
   */
  private _openTab(tab: Tab) {
    if (tab === this._tab()) return;
    if (tab === 'days') this._resetDraft();
    const day = tab === 'days' ? this._draft.end : (this._resolved()?.end ?? null);
    if (tab !== 'rolling') this._showYearOf(day ?? this._latest());
    this._view = tab === 'calendar' ? 'year' : tab;
  }

  /** Put the year grid's Tab stop on the selected cell, else on the latest month. */
  private _resetPeriodFocus() {
    const period = this._period();
    if (
      period &&
      period.kind !== 'rolling' &&
      period.kind !== 'range' &&
      period.year === this._year
    ) {
      const cell = PERIOD_ROWS.flat().find(
        (c) => c.kind === period.kind && (c.kind === 'year' || c.index === period.index),
      );
      if (cell) {
        this._periodFocus = { row: cell.row, col: cell.col };
        return;
      }
    }
    const latest = this._latest();
    const month = latest.year === this._year ? latest.month - 1 : 0;
    this._periodFocus = { row: Math.floor(month / 3), col: 3 + (month % 3) };
  }

  private _setView(view: View, focusGrid = false) {
    this._view = view;
    this._focusGridAfterUpdate = focusGrid;
  }

  /** The years the year list offers: from `min`, or a century back, to the latest year. */
  private _yearBounds(): [number, number] {
    const latest = this._latest().year;
    const min = this._min();
    return [min ? min.year : Math.min(latest, this._year) - YEAR_REACH, latest];
  }

  private _onTitleClick = () => {
    if (this._view === 'year') {
      const [first, last] = this._yearBounds();
      this._yearFocus = Math.min(Math.max(this._year, first), last);
      this._setView('years', true);
    } else if (this._view === 'years') this._setView('year', true);
  };

  private _canStep(direction: -1 | 1): boolean {
    const latest = this._latest();
    const minYear = this._minYear();
    // Over the year list the arrows have nothing to step: it scrolls instead.
    if (this._view !== 'year') return false;
    return direction < 0 ? this._year - 1 >= minYear : this._year + 1 <= latest.year;
  }

  private _step(direction: -1 | 1) {
    if (!this._canStep(direction)) return;
    this._year += direction;
    this._resetPeriodFocus();
  }

  // --- Selection -------------------------------------------------------------

  /** The value and the days it analyses, or null without a value. */
  private _pick(): PeriodPick | null {
    const resolved = this._resolved();
    return resolved
      ? {
          value: this.value,
          start: resolved.start.toString(),
          end: resolved.end.toString(),
          inProgress: resolved.inProgress,
        }
      : null;
  }

  /**
   * A completed pick: `change` when it changes the value. The panel closes
   * in any case, the period picked again included.
   */
  private _select(period: Period) {
    const value = formatValue(period);
    this.hasInteracted = true;
    if (value !== this.value) {
      this._selecting = true;
      this.value = value;
      const pick = this._pick();
      if (pick) this.dispatchEvent(new PeriodChangeEvent(pick));
    }
    this.hide();
    // Now, not once the panel has faded out: the next key goes to the field.
    this.focus();
  }

  /**
   * A day picked in the calendar sets the active end. Its `select` carries
   * the range the calendar drew: the day is its start, or its end.
   */
  private _onCalendarSelect = (e: CalendarSelectEvent) => {
    const period = parsePeriod(e.value);
    if (period?.kind !== 'range') return;
    this._setEnd(this._activeEnd, this._activeEnd === 'start' ? period.start : period.end);
  };

  /**
   * Set one end of the draft, then point at the end still to set: the end
   * after a start, the start after an end. A start past the end, or an end
   * before the start, begins again from that day. Both ends set: the range
   * becomes the value.
   */
  private _setEnd(which: RangeEnd, day: Day) {
    let { start, end } = this._draft;
    if (which === 'start') {
      start = day;
      if (end && compare(end, day) < 0) end = null;
      this._activeEnd = 'end';
    } else if (start && compare(day, start) < 0) {
      start = day;
      end = null;
    } else {
      end = day;
      this._activeEnd = 'start';
    }
    this._draft = { start, end };
    if (start && end) this._apply(start, end);
  }

  /**
   * The draft range becomes the value. The days the value already covers
   * keep it: `2026-Q4` picked as its own days stays a quarter, a pick all the same.
   */
  private _apply(start: Day, end: Day) {
    const resolved = this._resolved();
    const same = resolved && resolved.start.equals(start) && resolved.end.equals(end);
    this._select(same ? resolved.period : { kind: 'range', start, end });
  }

  /**
   * Escape drops a range with one end set, back to where the tab started;
   * the panel stays open. With nothing to drop, Escape closes the panel.
   */
  private _onViewKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || this._view !== 'days') return;
    const { start, end } = this._draft;
    if (!start === !end) return;
    this._resetDraft();
    // Handled: no ancestor sees the key, and the panel's close request is cancelled.
    e.preventDefault();
    e.stopPropagation();
  };

  /** A field takes focus: its end is the one the calendar sets, and the calendar shows its date. */
  private _activate(which: RangeEnd) {
    this._activeEnd = which;
    const day = this._draft[which];
    if (day) {
      this._year = day.year;
      this._month = day.month - 1;
    }
  }

  /** The two date fields of the Exact dates tab: From, then To. */
  private _fields(): HTMLInputElement[] {
    return [...(this.shadowRoot?.querySelectorAll<HTMLInputElement>('.date') ?? [])];
  }

  /**
   * A date typed in a field shows its month in the calendar; the value waits
   * for the field to be left. A year still being typed (`0202`) is not shown.
   */
  private _onFieldInput = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const day = input.validity.valid ? parseISO(input.value) : null;
    if (!day || day.year < 1000) return;
    this._year = day.year;
    this._month = day.month - 1;
  };

  /** Enter applies the typed dates, as leaving the fields does. */
  private _onFieldKeyDown = (e: KeyboardEvent) => {
    // A key in a field: no press in the calendar is under way.
    this._pressInCalendar = false;
    if (e.key !== 'Enter') return;
    // Handled: a pick moves focus to the field, and the key must not click it.
    e.preventDefault();
    this._applyFields('enter');
  };

  /**
   * Focus left both fields: moving from From to To applies nothing yet, nor
   * does a turn of the calendar's month or year, where the range goes on.
   */
  private _onFieldsFocusOut = (e: FocusEvent) => {
    const fields = e.currentTarget as HTMLElement;
    const next = e.relatedTarget as Node | null;
    if (fields.contains(next)) return;
    // A press, not the focus: Tab into the calendar leaves the fields.
    const pressed = this._pressInCalendar;
    this._pressInCalendar = false;
    this._applyFields(pressed ? 'keep' : 'leave');
  };

  /**
   * A press in the calendar: the focus it takes from a field goes there.
   * Safari focuses no button on a click, so `relatedTarget` can't tell. The
   * press lasts until its click: a finger's pointerdown comes at touchstart,
   * long before the emulated mouse events that move focus.
   */
  private _onCalendarPointerDown = () => {
    this._pressInCalendar = true;
  };

  private _onCalendarPressEnd = () => {
    // After the click's own focus change, which some browsers make on it.
    setTimeout(() => (this._pressInCalendar = false));
  };

  /**
   * Take the two typed dates into the draft, in order, and apply them when
   * both are set. A field cleared clears its end; a date out of reach, or
   * half typed, gets the draft's date back.
   * - `enter`: applies, the value's own days included (a pick, as a click).
   * - `leave`: applies only days that change the value, so a field merely
   *   visited leaves the panel open.
   * - `keep`: applies nothing: focus went on to the calendar, still choosing.
   */
  private _applyFields(when: 'enter' | 'leave' | 'keep') {
    const [from, to] = this._fields();
    if (!from || !to) return;
    const read = (input: HTMLInputElement, kept: Day | null) => {
      if (input.value === '' && !input.validity.badInput) return null;
      const day = input.validity.valid ? parseISO(input.value) : null;
      if (day) return day;
      input.value = kept?.toString() ?? '';
      return kept;
    };
    const a = read(from, this._draft.start);
    const b = read(to, this._draft.end);
    const [start, end] = a && b && compare(b, a) < 0 ? [b, a] : [a, b];
    // Lit sets a field only when its bound value changes: put the order back.
    from.value = start?.toString() ?? '';
    to.value = end?.toString() ?? '';
    this._draft = { start, end };
    if (!start || !end || when === 'keep') return;
    const resolved = this._resolved();
    const same = resolved && resolved.start.equals(start) && resolved.end.equals(end);
    if (when === 'leave' && same) return;
    this._apply(start, end);
  }

  /** The calendar moved to another month: the Calendar tab opens on its year. */
  private _onCalendarMonthChange = (e: CalendarMonthChangeEvent) => {
    const month = parseISO(`${e.month}-01`);
    if (!month) return;
    this._year = month.year;
    this._month = month.month - 1;
  };

  // --- Keyboard in the grids -------------------------------------------------

  private _rtl(): boolean {
    return this.matches(':dir(rtl)');
  }

  /** Arrow direction along the row, in reading order. */
  private _horizontal(key: string): -1 | 1 | 0 {
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return 0;
    return (key === 'ArrowRight') !== this._rtl() ? 1 : -1;
  }

  private _onPeriodKeyDown = (e: KeyboardEvent) => {
    let { row, col } = this._periodFocus;
    const h = this._horizontal(e.key);
    if (h) col = Math.max(0, Math.min(5, col + h));
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const down = e.key === 'ArrowDown';
      // The year spans the four rows: up and down stay on it.
      if (col === 0) return e.preventDefault();
      // A half-year spans two rows: moving from it goes to the next half-year.
      if (col === 1) row = Math.floor(row / 2) * 2 + (down ? 2 : -1);
      else row += down ? 1 : -1;
      if (row < 0 || row > 3) return e.preventDefault();
      if (col === 1) row = Math.floor(row / 2) * 2;
    } else if (e.key === 'Home') {
      if (e.ctrlKey) row = 0;
      col = 0;
    } else if (e.key === 'End') {
      if (e.ctrlKey) row = 3;
      col = 5;
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      this._step(e.key === 'PageUp' ? -1 : 1);
      e.preventDefault();
      this._focusGridAfterUpdate = true;
      return;
    } else return;
    e.preventDefault();
    this._periodFocus = { row, col };
    this._focusGridAfterUpdate = true;
  };

  /** APG tabs, with automatic activation: the arrows, Home and End open the tab they reach. */
  private _onTabsKeyDown = (e: KeyboardEvent) => {
    const index = TABS.indexOf(this._tab());
    const h = this._horizontal(e.key);
    let next: number;
    if (h) next = (index + h + TABS.length) % TABS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TABS.length - 1;
    else return;
    e.preventDefault();
    this._openTab(TABS[next]);
    this._focusTabAfterUpdate = true;
  };

  private _onYearsKeyDown = (e: KeyboardEvent) => {
    const [first, last] = this._yearBounds();
    const offset = this._yearFocus - first;
    const column = offset % YEAR_COLUMNS;
    const h = this._horizontal(e.key);
    let target = this._yearFocus;
    if (h) target += h;
    else if (e.key === 'ArrowUp') target -= YEAR_COLUMNS;
    else if (e.key === 'ArrowDown') target += YEAR_COLUMNS;
    else if (e.key === 'Home') target = e.ctrlKey ? first : this._yearFocus - column;
    else if (e.key === 'End') {
      target = e.ctrlKey ? last : this._yearFocus - column + YEAR_COLUMNS - 1;
    } else if (e.key === 'PageUp') target -= YEAR_PAGE;
    else if (e.key === 'PageDown') target += YEAR_PAGE;
    else return;
    e.preventDefault();
    this._yearFocus = Math.max(first, Math.min(last, target));
    this._focusGridAfterUpdate = true;
  };

  // --- Render ----------------------------------------------------------------

  override render() {
    const lang = this._localize.lang();
    const term = this._localize.term.bind(this._localize);
    const view = this._view;
    const current = this._tab();
    const resolved = this._resolved();
    const labels: Record<Tab, string> = {
      calendar: term('periodCalendar'),
      rolling: term('periodRolling'),
      days: term('exactDates'),
    };

    const icon = staticTag('icon');
    const popover = staticTag('popover');
    const invalid = this.required && !resolved && this.hasInteracted;
    return staticHtml`
      <button
        class="trigger"
        part="trigger"
        id="trigger"
        type="button"
        role="combobox"
        aria-haspopup="dialog"
        aria-controls="panel"
        aria-label=${this._name()}
        aria-required=${this.required ? 'true' : nothing}
        aria-invalid=${invalid ? 'true' : nothing}
        ?disabled=${this.disabled}
        @click=${this._onTriggerClick}
        @keydown=${this._onTriggerKeyDown}
      >
        <span
          class="icon"
          part="icon"
          aria-hidden="true"
          ><slot name="icon"><${icon} name="lucide:calendar-range"></${icon}></slot
        ></span>
        <span class="name"
          ><span
            class=${resolved ? 'label' : 'label placeholder'}
            part="label"
            >${resolved ? this.valueText : this.placeholder || term('choosePeriod')}</span
          > ${
            resolved?.inProgress
              ? html`<span
                  class="status"
                  part="status"
                  >${term('toDate')}</span
                >`
              : nothing
          }</span
        >
        <span
          class="chevron"
          part="chevron"
          aria-hidden="true"
        ></span>
      </button>
      <${popover}
        class="popover"
        exportparts="body:panel"
        for="trigger"
        placement=${this.placement}
        without-arrow
        @focusout=${this._onPanelFocusOut}
      >
      <div
        class="content"
        id="panel"
        role="dialog"
        aria-label=${this._name()}
      >
        <div
          class="tabs"
          data-tab=${current}
          role="tablist"
          aria-label=${term('periodType')}
          @keydown=${this._onTabsKeyDown}
        >
          ${TABS.map(
            (tab) =>
              html`<button
                type="button"
                class="tab"
                role="tab"
                id="${this._id}-tab-${tab}"
                aria-selected=${tab === current ? 'true' : 'false'}
                aria-controls="${this._id}-panel"
                tabindex=${tab === current ? 0 : -1}
                @click=${() => this._openTab(tab)}
              >
                ${labels[tab]}
              </button>`,
          )}
        </div>

        <div
          class="view"
          role="tabpanel"
          id="${this._id}-panel"
          aria-labelledby="${this._id}-tab-${current}"
          data-view=${view}
          @keydown=${this._onViewKeyDown}
        >
          ${
            view === 'days'
              ? this._renderDays(lang)
              : view === 'rolling'
                ? this._renderRolling(lang)
                : this._renderHeader(lang)
          }
          ${view === 'year' ? this._renderYear(lang) : view === 'years' ? this._renderYears(lang) : nothing}

          <!-- The year list is a step on the way to a year: it covers the
               summary, which stays in place, out of reach, so the panel keeps
               its size. -->
          <div
            class="below"
            ?inert=${view === 'years'}
          >
            <p
              class="summary"
              role="status"
              ?hidden=${!resolved}
            >
              <span class="summary-label">${term('analyzed')}</span>
              <span class="summary-range"
                >${resolved ? this._rangeText(resolved.start, resolved.end, lang) : ''}</span
              >
              ${
                resolved?.inProgress
                  ? html`<span class="summary-status">${term('toDate')}</span>`
                  : nothing
              }
            </p>
          </div>
        </div>
      </div>
      </${popover}>
    `;
  }

  /**
   * The rolling periods, each with the days it covers. The days describe the
   * button rather than name it, so its name stays what it shows first.
   */
  private _renderRolling(lang: string): TemplateResult {
    const term = this._localize.term.bind(this._localize);
    return html`<div
      class="durations"
      role="group"
      aria-label=${term('rollingPeriods')}
    >
      ${this._presets().map((p, i) => {
        const pressed = this.value === formatValue(p);
        const days = resolveDays(p, this._options());
        const id = `${this._id}-days-${i}`;
        return html`<button
          type="button"
          class="duration"
          aria-pressed=${pressed ? 'true' : 'false'}
          aria-describedby=${id}
          @click=${() => this._select(p)}
        >
          <span class="duration-name">${term('lastDuration', p.amount, p.unit)}</span>
          <span
            class="duration-days"
            id=${id}
            aria-hidden="true"
            >${this._rangeText(days.start, days.end, lang)}</span
          >
        </button>`;
      })}
    </div>`;
  }

  private _rangeText(a: Day, b: Day, lang: string): string {
    return formatDayRange(a, b, lang);
  }

  private _presets() {
    return this.presets
      .split(/\s+/)
      .map((v) => parsePeriod(v))
      .filter((p): p is Extract<Period, { kind: 'rolling' }> => p?.kind === 'rolling');
  }

  /** ‹ year ›: the arrows step a year; over the year list they hide. The calendar has its own. */
  private _renderHeader(lang: string): TemplateResult {
    const term = this._localize.term.bind(this._localize);
    const years = this._view === 'years';
    return html`<div class="header">
      <button
        type="button"
        class="nav prev"
        ?data-hidden=${years}
        aria-label=${term('previousYear')}
        ?disabled=${!this._canStep(-1)}
        @click=${() => this._step(-1)}
      >
        <span
          class="glyph"
          aria-hidden="true"
        ></span>
      </button>
      ${this._renderTitle(lang)}
      <button
        type="button"
        class="nav next"
        ?data-hidden=${years}
        aria-label=${term('nextYear')}
        ?disabled=${!this._canStep(1)}
        @click=${() => this._step(1)}
      >
        <span
          class="glyph"
          aria-hidden="true"
        ></span>
      </button>
    </div>`;
  }

  private _renderTitle(lang: string): TemplateResult {
    const term = this._localize.term.bind(this._localize);
    const text = formatPeriod(String(this._year).padStart(4, '0'), lang);
    return html`<button
      type="button"
      class="title zoom"
      aria-label="${text}, ${term('chooseYear')}"
      aria-expanded=${this._view === 'years' ? 'true' : 'false'}
      @click=${this._onTitleClick}
    >
      <span id=${this._titleId}>${text}</span>
      <span
        class="glyph"
        aria-hidden="true"
      ></span>
    </button>`;
  }

  private _renderYear(lang: string): TemplateResult {
    const term = this._localize.term.bind(this._localize);
    const year = this._year;
    const period = this._period();
    const yearText = formatPeriod(String(year).padStart(4, '0'), lang);
    const calendar = period && period.kind !== 'rolling' && period.kind !== 'range' ? period : null;
    const here = calendar?.year === year;
    const [selA, selB] = here ? calendarFrame(calendar.kind, year, calendar.index) : [null, null];
    const monthName = dateFormat(lang, { month: 'short' });
    const focus = cellAt(this._periodFocus.row, this._periodFocus.col);

    const renderCell = (c: PeriodCell) => {
      const [a, b] = calendarFrame(c.kind, year, c.index);
      const selected = here && calendar.kind === c.kind && calendar.index === c.index;
      const covered = !selected && here && compare(a, selA!) >= 0 && compare(b, selB!) <= 0;
      const disabled = !this._selectable(c.kind, year, c.index);
      const value = formatValue({ kind: c.kind, year, index: c.index });
      const text =
        c.kind === 'month'
          ? monthName.format(toEpoch(firstOfMonth(year, c.index + 1)))
          : c.kind === 'year'
            ? term('yearShort')
            : term(c.kind === 'quarter' ? 'quarterShort' : 'halfShort', c.index + 1);
      // The year is named "Year 2026", so its name holds what it shows (WCAG 2.5.3).
      const full = c.kind === 'year' ? term('wholeYear', yearText) : formatPeriod(value, lang);
      return html`<button
        type="button"
        class="cell ${c.kind === 'month' ? '' : 'head'}"
        role="gridcell"
        data-value=${value}
        data-range=${selected ? 'edge' : covered ? 'middle' : nothing}
        aria-rowspan=${c.kind === 'half' ? '2' : c.kind === 'year' ? '4' : nothing}
        aria-selected=${selected ? 'true' : 'false'}
        aria-disabled=${disabled ? 'true' : nothing}
        tabindex=${focus.kind === c.kind && focus.index === c.index ? 0 : -1}
        @click=${() => {
          this._periodFocus = { row: c.row, col: c.col };
          if (!disabled) this._select({ kind: c.kind, year, index: c.index });
        }}
      >
        ${this._cellText(text, full)}
      </button>`;
    };

    return html`
      <div
        class="grid periods"
        role="grid"
        aria-labelledby=${this._titleId}
        @keydown=${this._onPeriodKeyDown}
      >
        ${PERIOD_ROWS.map(
          (row) =>
            html`<div
              class="row"
              role="row"
            >
              ${row.map(renderCell)}
            </div>`,
        )}
      </div>
    `;
  }

  /**
   * A cell shows a short text (`Oct`, `Q4`) and is named in full (`October
   * 2026`). The full name is its content, not an `aria-label`: a name that
   * does not contain the visible text fails speech users (WCAG 2.5.3).
   */
  private _cellText(short: string, full: string): TemplateResult {
    return html`<span aria-hidden="true">${short}</span
      ><span class=${cls('visually-hidden')}>${full}</span>`;
  }

  private _renderYears(lang: string): TemplateResult {
    const [first, last] = this._yearBounds();
    const resolved = this._resolved();
    const period = resolved?.period;
    const thisYear = today().year;
    const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    const rows = Array.from({ length: Math.ceil(years.length / YEAR_COLUMNS) }, (_, r) =>
      years.slice(r * YEAR_COLUMNS, (r + 1) * YEAR_COLUMNS),
    );
    return html`
      <div
        class="grid years"
        role="grid"
        aria-label=${capitalize(this._localize.term('chooseYear'), lang)}
        @keydown=${this._onYearsKeyDown}
      >
        ${rows.map(
          (row) =>
            html`<div
              class="row"
              role="row"
            >
              ${row.map((y) => {
                const value = String(y).padStart(4, '0');
                const selected = period?.kind === 'year' && period.year === y;
                const covered = !selected && resolved?.end.year === y;
                const disabled = !this._selectable('year', y, 0);
                return html`<button
                  type="button"
                  class="cell"
                  role="gridcell"
                  data-value=${value}
                  data-range=${selected ? 'edge' : covered ? 'middle' : nothing}
                  aria-selected=${selected ? 'true' : 'false'}
                  aria-current=${y === thisYear ? 'date' : nothing}
                  aria-disabled=${disabled ? 'true' : nothing}
                  tabindex=${y === this._yearFocus ? 0 : -1}
                  @click=${() => {
                    if (disabled) return;
                    this._year = y;
                    this._resetPeriodFocus();
                    this._setView('year', true);
                  }}
                >
                  ${this._cellText(String(y), formatPeriod(value, lang))}
                </button>`;
              })}
            </div>`,
        )}
      </div>
    `;
  }

  /**
   * Exact dates: two date fields, From and To, where a distant date is typed,
   * above a range calendar where a near one is clicked. Both show what the
   * value analyses; the calendar changes it once a range is complete, the
   * fields once they are left, other than by a click in the calendar.
   */
  private _renderDays(lang: string): TemplateResult {
    const term = this._localize.term.bind(this._localize);
    const latest = this._latest().toString();
    const field = (which: RangeEnd, label: string) =>
      html`<label
        class="field"
        ?data-active=${this._activeEnd === which}
      >
        <span class="field-label">${label}</span>
        <input
          class="date"
          type="date"
          .value=${this._draft[which]?.toString() ?? ''}
          min=${this.min || nothing}
          max=${latest}
          @input=${this._onFieldInput}
          @keydown=${this._onFieldKeyDown}
          @focus=${() => this._activate(which)}
        />
      </label>`;
    return html`
      <div
        class="fields"
        @focusout=${this._onFieldsFocusOut}
      >
        ${field('start', term('rangeFrom'))} ${field('end', term('rangeTo'))}
      </div>
      <p class="hint">${term(this._activeEnd === 'start' ? 'chooseStartDate' : 'chooseEndDate')}</p>
      ${this._renderCalendar(lang)}
    `;
  }

  /**
   * The calendar of the Exact dates tab: a click sets the active end. It
   * shows the draft, a start alone as one day.
   */
  private _renderCalendar(lang: string): TemplateResult {
    const calendarTag = staticTag('calendar');
    const { start, end } = this._draft;
    const shown = start ?? end;
    const draft = shown ? rangeISO(shown, end ?? shown) : '';
    const month = formatValue({ kind: 'month', year: this._year, index: this._month });
    // `lang`: the calendar looks for the closest `[lang]`, and a parent of the
    // picker is out of its reach from inside this shadow root.
    return staticHtml`<${calendarTag}
      class="calendar"
      selection="range"
      range-end=${this._activeEnd}
      lang=${lang}
      .value=${live(draft)}
      .month=${month}
      .min=${this.min}
      .max=${this._latest().toString()}
      @select=${this._onCalendarSelect}
      @month-change=${this._onCalendarMonthChange}
      @pointerdown=${this._onCalendarPointerDown}
      @click=${this._onCalendarPressEnd}
      @pointercancel=${this._onCalendarPressEnd}
    ></${calendarTag}>`;
  }
}

// Types `addEventListener('change', …)` as `PeriodChangeEvent` on this element
// (the global event map can't be augmented for the colliding name `change`).
// See the SegmentedControl interface in segmented-control.ts for the full rationale and the gotchas.
export interface PeriodPicker {
  addEventListener<K extends keyof PeriodPickerEventMap>(
    type: K,
    listener: (this: PeriodPicker, ev: PeriodPickerEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof PeriodPickerEventMap>(
    type: K,
    listener: (this: PeriodPicker, ev: PeriodPickerEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
