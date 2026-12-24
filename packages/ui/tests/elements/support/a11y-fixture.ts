/**
 * Fixture contract for the axe-core a11y suite (`a11y/a11y.browser.test.ts`).
 *
 * One fixture file per element under `a11y/fixtures/`. Each declares the
 * canonical markup for the element in one or more states, plus — for states a
 * user only reaches by interacting (an open dropdown, a modal dialog, a visible
 * tooltip) — a `setup` that drives the element there with the shared `userEvent`
 * helpers, exactly like the behavioral suites.
 *
 * `name` matches the element's `name` in `elements.json` (the single source of
 * truth), NOT the `l-` tag — so native CSS-only elements (button, checkbox,
 * close-button, …), which have no custom tag, fit the same contract as custom
 * elements. Style the controls around the element with Luxen (`class="l-button"` on
 * a trigger): axe scans them too, and a bare `<button>` takes the browser's own
 * colors, white on light grey in dark mode in WebKit on Linux, which only CI shows.
 * The completeness guard in the spec reads `elements.json` and fails
 * when an element has no fixture and is not in some fixture's `covers`.
 */

/** A rule switched off for a fixture/state, with a justification reviewed like code. */
export interface DisabledRule {
  /** axe rule id, e.g. 'color-contrast', 'aria-required-children'. */
  id: string;
  /** Why it is off. `KNOWN-ISSUE: backlog` marks a real finding tracked for a source fix. */
  reason: string;
}

/**
 * A result axe could not decide, checked another way. First try to let axe decide:
 * wait for the end of an animation, or give the fixture a more realistic content.
 */
export interface UndecidedResult {
  /** axe rule id, e.g. 'color-contrast'. */
  id: string;
  /** The `cause` the failing test prints, e.g. 'pseudoContent'. Omit it when axe gives none. */
  cause?: string;
  /** What makes the result fine, and where it is checked. */
  reason: string;
}

/** A single named state of an element. */
export interface FixtureState {
  /** Markup mounted into the page. */
  html: string;
  /** Drive the element to this state the way a user would, before axe runs. */
  setup?: (host: HTMLElement) => Promise<void> | void;
  /** Rules disabled for this state only (merged with the fixture-level list). */
  disabledRules?: DisabledRule[];
  /** Results axe cannot decide in this state (merged with the fixture-level list). */
  undecided?: UndecidedResult[];
}

export interface A11yFixture {
  /** Element name, matching `name` in `elements.json` (e.g. 'button', 'dropdown'). */
  name: string;
  /** Extra element names this fixture also exercises (sub-items: 'dropdown-item', …). */
  covers?: string[];
  /** Named states — a plain HTML string, or an object with `setup`/`disabledRules`. */
  states: Record<string, string | FixtureState>;
  /** Rules disabled for every state of this fixture, each justified. */
  disabledRules?: DisabledRule[];
  /** Results axe cannot decide in any state of this fixture, each justified. */
  undecided?: UndecidedResult[];
}

/** Identity helper that gives fixture files full type-checking and inference. */
export function defineA11yFixture(fixture: A11yFixture): A11yFixture {
  return fixture;
}

/** Normalize a state declaration (string shorthand → full object). */
export function normalizeState(state: string | FixtureState): FixtureState {
  return typeof state === 'string' ? { html: state } : state;
}
