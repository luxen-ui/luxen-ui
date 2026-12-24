import type { ReactiveController, ReactiveControllerHost } from 'lit';
import en from '../translations/en.js';

/**
 * In-house localization for the built-in UI strings the elements ship (button
 * labels, "Loading", toolbar names…). Deliberately tiny and dependency-free:
 *
 * - A `Map` registry of translations keyed by lowercased `$code`.
 * - A pure `resolveTerm()` (no DOM) so the registry/fallback logic is unit-
 *   testable in plain Node — this is also what guarantees SSR safety: importing
 *   this module, or any element, never touches `document`/`window` at module
 *   scope, and `resolveTerm` returns correct English with no DOM present.
 * - A `LocalizeController` (Lit ReactiveController) that resolves the active
 *   language from the closest `[lang]` ancestor and re-renders connected
 *   elements when `<html lang>`/`<html dir>` changes, via ONE lazily-created
 *   MutationObserver (created in `hostConnected`, which only runs in a browser).
 *
 * Consumers activate a locale with a side-effect import, e.g.
 * `import 'luxen-ui/translations/fr'`. English is always bundled as the fallback.
 *
 * Precedence: an explicit consumer-provided label (host `aria-label`, a prop)
 * always wins — elements only fall back to a localized default when nothing was
 * supplied.
 */

/** Direction of a locale's script. */
export type Direction = 'ltr' | 'rtl';

/**
 * The full term catalog. New terms added later MUST be optional (`?`) so existing
 * community locales keep working and fall back to English per-term. Plurals and
 * interpolation are plain functions per locale (no ICU/MessageFormat).
 */
export interface LuxenTranslation {
  /** BCP-47 code, e.g. `en`, `fr`, `fr-CA`. */
  $code: string;
  /** Human-readable name, e.g. `English`, `Français`. */
  $name: string;
  /** Script direction. */
  $dir: Direction;

  // Shared
  loading: string;
  close: string;

  // alert-dialog
  confirm?: string;
  cancel?: string;

  // carousel
  previousSlide: string;
  nextSlide: string;
  toggleFullscreen: string;
  goToSlide: (n: number) => string;
  goToSlides?: (first: number, last: number) => string;
  slidePosition?: (n: number, total: number) => string;
  carousel?: string;
  slide?: string;
  startRotation?: string;
  stopRotation?: string;

  // input-group
  showPassword?: string;

  // file-input
  dropFiles?: (multiple: boolean) => string;
  selectedFiles?: string;
  removeFile?: (name: string) => string;
  fileTypeNotAccepted?: string;
  fileTooLarge?: (maxSize: string) => string;
  filesAdded?: (count: number, refused: number) => string;
  fileRemoved?: (name: string) => string;
  oneFileOnly?: (name: string) => string;
  foldersNotAccepted?: string;
  noFileInFolder?: string;

  // number-input
  increaseValue: string;
  decreaseValue: string;

  // slider
  rangeMinimum?: string;
  rangeMaximum?: string;

  // combobox
  clear?: string;
  noResults?: string;
  selectOption?: string;
  suggestions?: string;

  // select
  search?: string;
  options?: string;

  // command
  resultCount?: (count: number) => string;

  // tag
  remove?: string;

  // kbd — spoken names of keys, read by screen readers
  keyCommand?: string;
  keyControl?: string;
  keyOption?: string;
  keyAlt?: string;
  keyShift?: string;
  keyWindows?: string;
  keyArrowUp?: string;
  keyArrowDown?: string;
  keyArrowLeft?: string;
  keyArrowRight?: string;
  keyEscape?: string;
  keyEnter?: string;
  keyBackspace?: string;
  keyDelete?: string;
  keyTab?: string;
  keySpace?: string;
  keyHome?: string;
  keyEnd?: string;
  keyPageUp?: string;
  keyPageDown?: string;

  // prose-editor
  richTextEditor: string;
  formatting: string;
  heading1: string;
  heading2: string;
  heading3: string;
  bold: string;
  italic: string;
  underline: string;
  strikethrough: string;
  highlight: string;
  bulletList: string;
  orderedList: string;
  blockquote: string;
  codeBlock: string;
  horizontalRule: string;
  link: string;
  emoji: string;
  attachFile: string;
  undo: string;
  redo: string;
  apply?: string;
  linkAddress?: string;
  linkInvalid?: string;
  removeLink?: string;
  fillField?: string;

  // data-table
  columns?: string;
  moveColumnUp?: (column: string) => string;
  moveColumnDown?: (column: string) => string;
  resetColumns?: string;
  expandRow?: string;
  collapseRow?: string;
  showMore?: string;
  noData?: string;
  sortedAscending?: (column: string) => string;
  sortedDescending?: (column: string) => string;
  selectRow?: string;
  selectAllRows?: string;
  rowsSelected?: (count: number) => string;
  filterColumn?: (column: string, active: boolean) => string;
  filterContains?: string;
  pagination?: string;
  previousPage?: string;
  nextPage?: string;
  pageOf?: (page: number, count: number) => string;
  rowLevel?: (level: number) => string;
  loadFailed?: string;
  retry?: string;

  // stories-viewer
  stories: string;
  storyPosition?: (n: number, total: number) => string;
  chapterPosition?: (n: number, total: number) => string;
  openStory?: string;
  storySeen?: (name: string) => string;
  videoError?: string;
  previousStory: string;
  nextStory: string;
  mute: string;
  unmute: string;
  play?: string;
  pause?: string;

  // rating
  ratingStars?: (count: number) => string;
  ratingValue?: (value: number, max: number) => string;
  selectRating?: string;

  // calendar
  previousMonth?: string;
  nextMonth?: string;
  previousYear?: string;
  nextYear?: string;
  chooseMonth?: string;
  chooseYear?: string;
  chooseStartDate?: string;
  chooseEndDate?: string;
  marked?: string;
  week?: string;
  weekAbbr?: string;
  weekNumber?: (number: number) => string;

  // period-picker
  period?: string;
  choosePeriod?: string;
  wholeYear?: (year: string) => string;
  yearShort?: string;
  periodType?: string;
  periodCalendar?: string;
  periodRolling?: string;
  exactDates?: string;
  rangeFrom?: string;
  rangeTo?: string;
  analyzed?: string;
  toDate?: string;
  rollingPeriods?: string;
  dateOrLater?: (date: string) => string;
  dateOrEarlier?: (date: string) => string;
  quarterShort?: (n: number) => string;
  halfShort?: (n: number) => string;
  quarterOfYear?: (n: number, year: number) => string;
  halfOfYear?: (n: number, year: number) => string;
  lastDuration?: (amount: number, unit: 'day' | 'week' | 'month' | 'year') => string;
}

/** A localizable term key — every `LuxenTranslation` field except the metadata ones. */
export type TermKey = keyof Omit<LuxenTranslation, '$code' | '$name' | '$dir'>;

const registry = new Map<string, LuxenTranslation>();

/** Register (or replace) a locale. Idempotent; keyed by lowercased `$code`. */
export function registerTranslation(...translations: LuxenTranslation[]): void {
  for (const t of translations) registry.set(t.$code.toLowerCase(), t);
}

// English is always available as the ultimate fallback. Registered eagerly at
// module load (pure Map write — SSR-safe).
registerTranslation(en);

/** Resolve a locale: exact (`fr-ca`) → primary subtag (`fr`) → English. */
export function getTranslation(lang: string): LuxenTranslation {
  // Without the Unicode extension: `fa-IR-u-ca-gregory` speaks `fa-IR`.
  const code = lang.toLowerCase().replace(/-u-.*$/, '');
  return registry.get(code) ?? registry.get(code.split('-')[0]) ?? en;
}

/**
 * Pure term resolution — no DOM, safe to call in Node. Per-term fallback to
 * English when a registered locale omits an (optional) term.
 */
export function resolveTerm<K extends TermKey>(
  lang: string,
  key: K,
  ...args: NonNullable<LuxenTranslation[K]> extends (...a: infer A) => string ? A : []
): string {
  const translation = getTranslation(lang);
  const value = translation[key] ?? en[key];
  // `?? ''` only triggers if English itself omits an optional term — a bug, but
  // an empty label degrades better than a runtime `undefined`.
  return typeof value === 'function'
    ? (value as (...a: unknown[]) => string)(...args)
    : (value ?? '');
}

// --- DOM controller (browser only) -----------------------------------------

type LocalizeHost = ReactiveControllerHost & HTMLElement;

const connectedHosts = new Set<LocalizeHost>();
let observer: MutationObserver | undefined;

/** Lazily start the single document-level observer (browser only, once). */
function ensureObserver(): void {
  if (observer || typeof MutationObserver === 'undefined' || !globalThis.document) return;
  observer = new MutationObserver(() => {
    for (const host of connectedHosts) host.requestUpdate();
  });
  observer.observe(globalThis.document.documentElement, {
    attributes: true,
    attributeFilter: ['lang', 'dir'],
  });
}

/**
 * Attach to a Lit element to read localized terms. Re-renders the host when the
 * document language/direction changes.
 *
 * ```ts
 * private _localize = new LocalizeController(this);
 * // …in render():
 * html`<button aria-label=${this._localize.term('nextSlide')}>…`
 * ```
 *
 * Limitation: language is resolved from the closest `[lang]` ancestor in the
 * same tree (`Element.closest`), which does not cross shadow boundaries. An
 * element nested inside another component's shadow root resolves against the
 * document, not an intermediate shadow host's `lang`.
 */
export class LocalizeController implements ReactiveController {
  private host: LocalizeHost;

  constructor(host: LocalizeHost) {
    this.host = host;
    host.addController(this);
  }

  hostConnected(): void {
    connectedHosts.add(this.host);
    ensureObserver();
  }

  hostDisconnected(): void {
    connectedHosts.delete(this.host);
  }

  /** The active BCP-47 language for this host (closest `[lang]` → `<html lang>` → `en`). */
  lang(): string {
    const doc = globalThis.document;
    if (!doc) return 'en'; // SSR / Node
    // `getAttribute` (not `.lang`) so no `Element`→`HTMLElement` cast is needed.
    const scoped = this.host.closest?.('[lang]')?.getAttribute('lang');
    return scoped || doc.documentElement.lang || 'en';
  }

  /** The active script direction for this host's language. */
  dir(): Direction {
    return getTranslation(this.lang()).$dir;
  }

  /** Resolve a localized term for the host's active language. */
  term<K extends TermKey>(
    key: K,
    ...args: NonNullable<LuxenTranslation[K]> extends (...a: infer A) => string ? A : []
  ): string {
    return resolveTerm(this.lang(), key, ...args);
  }
}
