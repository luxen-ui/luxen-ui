import { css, html, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit';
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
import rawStyles from './period-picker.shadow.css?inline';
import {
  capitalize,
  compare,
  dateFormat,
  firstOfMonth,
  gregorianLang,
  parseISO,
  rangeISO,
  today,
  toEpoch,
  type Day,
} from './dates.js';
import {
  calendarFrame,
  comparisonPeriod,
  formatDay,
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
import '../icon/index.js';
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

/**
 * The edge and the shadow of the pill behind the open tab, as on
 * `l-segmented-control`. The edge stays under 3:1 against the rail; a stronger
 * ring reaches it for readers who ask for more contrast.
 *
 * Kept out of the `.css` file: for older targets, Vite's CSS minifier rewrites
 * `light-dark()` into variables set by the page's own stylesheet, which a shadow
 * root cannot count on, and the pill would lose both.
 */
const schemeStyles = css`
  .tabs {
    --_pill-shadow:
      inset 0 0 0 1px light-dark(rgb(0 0 0 / 0.16), rgb(255 255 255 / 0.24)),
      0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.08);
  }

  @media (prefers-contrast: more) {
    .tabs {
      --_pill-shadow: inset 0 0 0 1px
        light-dark(var(--l-color-border-control), var(--l-color-text-secondary));
    }
  }
`;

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
 * @cssproperty [--caret-icon=var(--l-icon-chevron-down)] - Chevron glyph as a `url()`, for this element alone.
 * @cssproperty [--width=20rem] - Width of the panel.
 * @cssproperty [--cell-background-color-selected=var(--l-form-control-activated-color)] - Fill of the selected cell and of the ends of a range, in the grids and in the calendar.
 * @cssproperty [--cell-text-color-selected=var(--l-form-control-activated-content-color)] - Text on the selected fill.
 * @cssproperty [--range-color] - Tint of the cells the selection covers, in the grids and in the calendar. Default: `--cell-background-color-selected` at 22%.
 *
 * @customElement l-period-picker
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class PeriodPicker extends LuxenFormAssociatedElement {
  static override styles = [
    hostStyles,
    visuallyHiddenStyles,
    pickerCoreStyles,
    schemeStyles,
    styles,
  ];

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

  /**
   * Earliest selectable day, ISO 8601 (`2020-01-01`). Default: none. A period
   * that starts before it is cut there; one that ends before it is invalid.
   */
  @property()
  accessor min = '';

  /**
   * Latest selectable day, ISO 8601. Default: today, so the future is disabled.
   * A period still in progress, and a rolling period, end on this day; one that
   * starts after it is invalid.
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
   * custom range value, empty from any other: the value changes once it is
   * applied, by the pick that completes it, Enter, or leaving the panel.
   */
  @state() private accessor _draft: { start: Day | null; end: Day | null } = {
    start: null,
    end: null,
  };
  /** The end the next click in the calendar sets: its field is highlighted. */
  @state() private accessor _activeEnd: RangeEnd = 'start';
  /** Why the date typed in a field was refused. */
  @state() private accessor _fieldError: { end: RangeEnd; text: string } | null = null;
  /** The dates refused, as typed: they stay in their fields, out of the draft. */
  @state() private accessor _refused: Partial<Record<RangeEnd, string>> = {};
  /** The press under way started outside the panel: its release dismisses the panel. */
  private _pressedOutside = false;
  /** Timer that draws the picker again when the day changes. */
  private _midnight: ReturnType<typeof setTimeout> | undefined;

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
    const resolved = this._resolved();
    // A custom range goes by the days it analyses, once cut to `min` and `max`.
    const value =
      resolved?.period.kind === 'range' ? rangeISO(resolved.start, resolved.end) : this.value;
    const text = formatPeriod(value, lang);
    const pick = this._pick();
    return pick && this.valueFormatter ? this.valueFormatter({ ...pick, text, lang }) : text;
  }

  /** Opens the panel. Does nothing when disabled. */
  show() {
    if (this.disabled) return;
    this._prepareOpen();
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
   * duration). A period still in progress, or cut by `min`, is compared over the
   * same number of days. Returns `{ value, start, end }`, or `null` without a value.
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
    this._scheduleMidnight();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('focusout', this._onHostFocusOut);
    this.removeEventListener('click', this._onHostClick);
    this.removeEventListener('invalid', this._onInvalid);
    this._stopWatchingPresses();
    clearTimeout(this._midnight);
  }

  /** The default latest day is today: the disabled cells, “to date” and the validity follow it. */
  private _scheduleMidnight() {
    clearTimeout(this._midnight);
    const now = Temporal.Now.zonedDateTimeISO();
    const next = now.toPlainDate().add({ days: 1 }).toZonedDateTime(now.timeZoneId);
    this._midnight = setTimeout(() => {
      this.requestUpdate();
      // The page's own message (`setCustomValidity`) outlasts the day.
      if (!this.validity.customError) this._syncForm();
      this._scheduleMidnight();
    }, next.epochMilliseconds - now.epochMilliseconds);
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
      this._syncForm();
    }
    this._describe(this._triggerEl);
    if (changed.has('disabled') && this.disabled) this.hide();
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

  /** About to open: the panel starts from the selection, whatever it showed last. */
  private _prepareOpen() {
    if (!this._popoverEl || this._popoverEl.open) return;
    this._showSelection();
    // The latest day may have changed since the last render.
    this.requestUpdate();
    this._pressedOutside = false;
    document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
    document.addEventListener('pointerup', this._onDocumentPointerUp, true);
  }

  private _stopWatchingPresses() {
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
    document.removeEventListener('pointerup', this._onDocumentPointerUp, true);
  }

  private _isOutsidePanel(e: Event): boolean {
    return !this._popoverEl || !e.composedPath().includes(this._popoverEl);
  }

  private _onDocumentPointerDown = (e: PointerEvent) => {
    this._pressedOutside = this._isOutsidePanel(e);
  };

  /**
   * A press outside the panel dismisses it on release, and applies the dates
   * it leaves behind. The release of a scroll never comes: it is cancelled.
   */
  private _onDocumentPointerUp = (e: PointerEvent) => {
    if (!this._popoverEl?.open) return this._stopWatchingPresses();
    if (this._pressedOutside && this._isOutsidePanel(e)) this._applyOnLeave();
  };

  /**
   * Once the panel is open, focus goes into it: to the selected cell or
   * duration, or to the highlighted date field.
   */
  private async _focusPanelOnOpen() {
    const popover = this._popoverEl;
    await this.updateComplete;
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
    this._prepareOpen();
    // The popover toggles in its own listener of this click, which runs after
    // this one and after the microtasks between them: look on the next task.
    setTimeout(() => void this._focusPanelOnOpen());
  };

  private _onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    this.show();
  };

  /** Tab past the panel's last control applies the dates and closes it; focus going back to the field keeps it. */
  private _onPanelFocusOut = (e: FocusEvent) => {
    const next = e.relatedTarget;
    if (!(next instanceof Node)) return;
    if (this._popoverEl?.contains(next) || next === this._triggerEl) return;
    this._applyOnLeave();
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

  /** Hand the value and its validity to the form. */
  private _syncForm() {
    this._syncFormValue(this._resolved() ? this.value : '');
    const problem = this._problem();
    if (problem) this.setValidity({ [problem.flag]: true }, problem.message);
    else this.setValidity();
  }

  /** What makes the value invalid: none where one is required, or one out of `min` and `max`. */
  private _problem(): {
    flag: 'valueMissing' | 'rangeUnderflow' | 'rangeOverflow';
    message: string;
  } | null {
    const resolved = this._resolved();
    if (!resolved) {
      return this.required
        ? { flag: 'valueMissing', message: this._localize.term('choosePeriod') }
        : null;
    }
    const min = this._min();
    if (compare(resolved.start, this._latest()) > 0) {
      return { flag: 'rangeOverflow', message: this._limitText('rangeOverflow') };
    }
    if (min && compare(resolved.end, min) < 0) {
      return { flag: 'rangeUnderflow', message: this._limitText('rangeUnderflow') };
    }
    return null;
  }

  /** “Choose Dec 17, 2026 or earlier”: the limit a date is past. */
  private _limitText(flag: 'rangeUnderflow' | 'rangeOverflow'): string {
    const lang = this._localize.lang();
    const min = this._min();
    return flag === 'rangeUnderflow' && min
      ? this._localize.term('dateOrLater', formatDay(min, lang))
      : this._localize.term('dateOrEarlier', formatDay(this._latest(), lang));
  }

  override formResetCallback() {
    this.value = this._defaultFormValue;
    super.formResetCallback();
    // The value may not change: `aria-invalid` still has to go.
    this.requestUpdate();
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

  /** What the Exact dates tab starts from: a custom range value, empty for any other. */
  private _initialDraft(): { start: Day | null; end: Day | null } {
    const resolved = this._resolved();
    return resolved?.period.kind === 'range'
      ? { start: resolved.start, end: resolved.end }
      : { start: null, end: null };
  }

  private _resetDraft() {
    this._setDraft(this._initialDraft());
    this._activeEnd = 'start';
  }

  /**
   * Set the draft and write it in the fields. Lit sets a field only when its
   * bound value changes: a date typed there since would stay.
   */
  private _setDraft(
    draft: { start: Day | null; end: Day | null },
    refused: Partial<Record<RangeEnd, string>> = {},
  ) {
    this._draft = draft;
    this._refused = refused;
    this._fieldError = null;
    const [from, to] = this._fields();
    if (from) from.value = this._fieldValue('start');
    if (to) to.value = this._fieldValue('end');
  }

  /** What a date field shows: its refused date, else its end of the draft. */
  private _fieldValue(which: RangeEnd): string {
    return this._refused[which] ?? this._draft[which]?.toString() ?? '';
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
    if (this._canStep(direction)) this._year += direction;
  }

  /** An arrow button turns the year; the grid's Tab stop goes to that year's selection, if any. */
  private _onArrowClick(direction: -1 | 1) {
    if (!this._canStep(direction)) return;
    this._step(direction);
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
   * in any case, the period picked again included. `leaving`: the press or the
   * Tab outside the panel closes it, and puts focus where it goes. Closed here,
   * the panel would open again on the click of a press on the field.
   */
  private _select(period: Period, { leaving = false } = {}) {
    const value = formatValue(period);
    const current = this._period();
    this.hasInteracted = true;
    if (!current || value !== formatValue(current)) {
      this._selecting = true;
      this.value = value;
      // Before `change`: its listeners read the form, or submit it.
      this._syncForm();
      const pick = this._pick();
      if (pick) this.dispatchEvent(new PeriodChangeEvent(pick));
    }
    if (leaving) return;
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
   * before the start, begins again from that day. The pick that completes the
   * range applies it. A start picked over the value's own end does not: that
   * end is still to confirm, or to pick again.
   */
  private _setEnd(which: RangeEnd, day: Day) {
    let { start, end } = this._draft;
    const kept = this._initialDraft().end;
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
    this._setDraft({ start, end });
    if (start && end && (which === 'end' || !kept?.equals(end))) this._apply(start, end);
  }

  /** Whether a range covers exactly the days of the value. */
  private _isValue(start: Day, end: Day): boolean {
    const resolved = this._resolved();
    return Boolean(resolved && resolved.start.equals(start) && resolved.end.equals(end));
  }

  /**
   * The draft range becomes the value. The days the value already covers
   * keep it: `2026-Q4` picked as its own days stays a quarter, a pick all the same.
   */
  private _apply(start: Day, end: Day, options?: { leaving?: boolean }) {
    const period = this._period();
    this._select(
      period && this._isValue(start, end) ? period : { kind: 'range', start, end },
      options,
    );
  }

  /** Focus or a press leaves the panel: a complete range that changes the value is applied. */
  private _applyOnLeave() {
    if (this._view !== 'days' || !this._takeFields()) return;
    const { start, end } = this._draft;
    if (start && end && !this._isValue(start, end)) this._apply(start, end, { leaving: true });
  }

  /** Whether the Exact dates tab holds dates not applied yet, typed or picked. */
  private _hasPendingDates(): boolean {
    const initial = this._initialDraft();
    const fields = this._fields();
    return (['start', 'end'] as const).some((which, i) => {
      const written = initial[which]?.toString() ?? '';
      const field = fields[i];
      return (
        (this._draft[which]?.toString() ?? '') !== written ||
        (field && (field.value !== written || field.validity.badInput))
      );
    });
  }

  /**
   * Escape goes back one step, the panel staying open: from the list of years
   * to the year, or from dates not applied yet to those the tab started from.
   * With nothing to go back from, Escape closes the panel.
   */
  private _onViewKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (this._view === 'years') {
      const inGrid = (e.target as Element).closest('[role="grid"]') !== null;
      this._setView('year', inGrid);
    } else if (this._view === 'days' && this._hasPendingDates()) this._resetDraft();
    else return;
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
   * A date typed in a field shows its month in the calendar; the value waits.
   * A year still being typed (`0202`) is not shown.
   */
  private _onFieldInput = (e: Event) => {
    // Native `input` is composed: it would reach the page as the picker's own.
    e.stopPropagation();
    this._fieldError = null;
    const input = e.target as HTMLInputElement;
    const day = input.validity.valid ? parseISO(input.value) : null;
    if (!day || day.year < 1000) return;
    this._year = day.year;
    this._month = day.month - 1;
  };

  /** Enter applies the typed dates, or goes to the field still empty. */
  private _onFieldKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    // Handled: a pick moves focus to the field, and the key must not click it.
    e.preventDefault();
    if (!this._takeFields()) return;
    const { start, end } = this._draft;
    if (start && end) this._apply(start, end);
    else this._fields()[start ? 1 : 0]?.focus();
  };

  /** Focus left both fields: their dates go in the calendar, where the range goes on. */
  private _onFieldsFocusOut = (e: FocusEvent) => {
    const fields = e.currentTarget as HTMLElement;
    if (!fields.contains(e.relatedTarget as Node | null)) this._takeFields();
  };

  /**
   * Take the typed dates into the draft, in order. A field cleared clears its
   * end; one half typed gets the draft's date back. A start typed past an end
   * left as it was drops that end, as a click does. Returns `false` when a date
   * is out of `min` and `max`: it stays in its field, with the reason, and the
   * other date is taken.
   */
  private _takeFields(): boolean {
    const [from, to] = this._fields();
    if (!from || !to) return true;
    const refused: Partial<Record<RangeEnd, string>> = {};
    let error: { end: RangeEnd; text: string } | null = null;
    const read = (which: RangeEnd, input: HTMLInputElement) => {
      const { badInput, rangeUnderflow, rangeOverflow } = input.validity;
      if (rangeUnderflow || rangeOverflow) {
        refused[which] = input.value;
        const text = this._limitText(rangeUnderflow ? 'rangeUnderflow' : 'rangeOverflow');
        error ??= { end: which, text };
        return null;
      }
      return badInput ? this._draft[which] : parseISO(input.value);
    };
    const kept = this._draft;
    let start = read('start', from);
    let end = read('end', to);
    const typed = (day: Day | null, was: Day | null) => Boolean(day && !(was && day.equals(was)));
    const typedStart = typed(start, kept.start);
    const typedEnd = typed(end, kept.end);
    const reversed = start && end && compare(end, start) < 0;
    if (reversed) {
      if (typedStart && !typedEnd) end = null;
      else [start, end] = [end, start];
    }
    this._setDraft({ start, end }, refused);
    this._fieldError = error;
    // A click in the calendar now sets the end refused, else the one not typed.
    const refusedEnd = (['start', 'end'] as const).find((which) => which in refused);
    if (refusedEnd) this._activeEnd = refusedEnd;
    else if (typedStart !== typedEnd) {
      // An end typed before the start became the start.
      this._activeEnd = typedStart || reversed ? 'end' : 'start';
    }
    return !refusedEnd;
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
    // The browser's own shortcuts, such as Alt+ArrowLeft for the previous page.
    if (e.altKey || e.metaKey) return;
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
    if (e.altKey || e.ctrlKey || e.metaKey) return;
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
    if (e.altKey || e.metaKey) return;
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
    // A disabled field is not validated.
    const invalid =
      !this.disabled && (this._flaggedInvalid || (this.hasInteracted && this._problem() !== null));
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
        exportparts="panel"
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
                >${resolved ? formatDayRange(resolved.start, resolved.end, lang) : ''}</span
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
    const current = this._period();
    const value = current ? formatValue(current) : '';
    return html`<div
      class="durations"
      role="group"
      aria-label=${term('rollingPeriods')}
    >
      ${this._presets().map((p, i) => {
        const pressed = value === formatValue(p);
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
            >${formatDayRange(days.start, days.end, lang)}</span
          >
        </button>`;
      })}
    </div>`;
  }

  private _presets() {
    return this.presets
      .split(/\s+/)
      .map((v) => parsePeriod(v))
      .filter((p): p is Extract<Period, { kind: 'rolling' }> => p?.kind === 'rolling');
  }

  /**
   * ‹ year ›: the arrows step a year; over the year list they hide. The calendar
   * has its own. `aria-disabled` at a limit, not `disabled`: an arrow that
   * disables itself while focused drops the keyboard focus to the page.
   */
  private _renderHeader(lang: string): TemplateResult {
    const term = this._localize.term.bind(this._localize);
    const years = this._view === 'years';
    return html`<div class="header">
      <button
        type="button"
        class="nav prev"
        ?data-hidden=${years}
        aria-label=${term('previousYear')}
        aria-disabled=${this._canStep(-1) ? nothing : 'true'}
        @click=${() => this._onArrowClick(-1)}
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
        aria-disabled=${this._canStep(1) ? nothing : 'true'}
        @click=${() => this._onArrowClick(1)}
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
    const now = today();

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
        aria-current=${
          c.kind === 'month' && year === now.year && c.index === now.month - 1 ? 'date' : nothing
        }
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
   * value analyses; a pick that completes the range changes it, as Enter in a
   * field and leaving the panel do.
   */
  private _renderDays(lang: string): TemplateResult {
    const term = this._localize.term.bind(this._localize);
    const latest = this._latest().toString();
    const error = this._fieldError;
    const errorId = `${this._id}-error`;
    const field = (which: RangeEnd, label: string) =>
      html`<label
        class="field"
        ?data-active=${this._activeEnd === which}
      >
        <span class="field-label">${label}</span>
        <input
          class="date"
          type="date"
          .value=${this._fieldValue(which)}
          min=${this.min || nothing}
          max=${latest}
          aria-invalid=${error?.end === which ? 'true' : nothing}
          aria-describedby=${error?.end === which ? errorId : nothing}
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
      <p
        class="error"
        id=${errorId}
        role="alert"
        ?data-shown=${error !== null}
      >
        ${error?.text ?? nothing}
      </p>
      <p
        class="hint"
        ?hidden=${error !== null}
      >
        ${term(this._activeEnd === 'start' ? 'chooseStartDate' : 'chooseEndDate')}
      </p>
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
      active-end=${this._activeEnd}
      lang=${gregorianLang(lang)}
      .value=${live(draft)}
      .month=${month}
      .min=${this.min}
      .max=${this._latest().toString()}
      @select=${this._onCalendarSelect}
      @month-change=${this._onCalendarMonthChange}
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
