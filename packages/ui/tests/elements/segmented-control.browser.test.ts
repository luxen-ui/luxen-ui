import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/segmented-control/index.js';
import type { SegmentedControl } from '../../src/html/elements/segmented-control/segmented-control.js';
import { waitForEvent } from './support/events.js';
import { userEvent } from './support/user-event.js';

// These tests drive l-segmented-control the way a person would — clicking
// segments, pressing arrow keys — and assert what a user (or their screen
// reader, or their CSS) observes: selection state, radio-group roles, keyboard
// focus, and the emitted `change` event. All interactions use userEvent
// (trusted CDP events). It is a light-DOM progressive element, so
// document.activeElement works directly.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-segmented-control');
  await settle();
  return host;
}

async function settle() {
  const sc = host?.querySelector<SegmentedControl & { updateComplete: Promise<unknown> }>(
    'l-segmented-control',
  );
  if (sc) await sc.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector<SegmentedControl>('l-segmented-control')!;

/** Name of the focused element: a segment's text, or the `aria-label` of the framing inputs. */
const focused = () =>
  document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim();

const radio = (name: string, opts?: { checked?: boolean }) =>
  page.getByRole('radio', { name, ...opts });

const BASIC = `
  <l-segmented-control label="View" value="board">
    <button value="list">List</button>
    <button value="board">Board</button>
    <button value="calendar">Calendar</button>
  </l-segmented-control>
`;

// ---------------------------------------------------------------------------
// Progressive upgrade
// ---------------------------------------------------------------------------

describe('l-segmented-control upgrades light-DOM buttons without an animation frame', () => {
  it('gives the host a radiogroup role', async () => {
    await mount(BASIC);
    expect(el().getAttribute('role')).toBe('radiogroup');
  });

  it('gives each button a radio role', async () => {
    await mount(BASIC);
    expect(el().querySelectorAll('[role="radio"]')).toHaveLength(3);
  });

  it('checks the segment named by `value`', async () => {
    await mount(BASIC);
    expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
  });

  it('falls back to an authored aria-checked when no value is set', async () => {
    await mount(`
      <l-segmented-control label="View">
        <button value="list">List</button>
        <button value="board" aria-checked="true">Board</button>
      </l-segmented-control>
    `);
    expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
  });

  it('defaults to the first segment when nothing is marked', async () => {
    await mount(`
      <l-segmented-control label="View">
        <button value="list">List</button>
        <button value="board">Board</button>
      </l-segmented-control>
    `);
    expect(radio('List', { checked: true }).elements()).toHaveLength(1);
  });

  it('squares an icon-only segment via data-icon-only', async () => {
    await mount(`
      <l-segmented-control label="Align">
        <button value="left" aria-label="Align left"><i>i</i></button>
        <button value="right" aria-label="Align right"></button>
      </l-segmented-control>
    `);
    const [left, right] = [...el().querySelectorAll('button')];
    expect(left.hasAttribute('data-icon-only')).toBe(false);
    expect(right.hasAttribute('data-icon-only')).toBe(true);
  });
});

/** A `<button>` as a framework would create it. */
function newSegment(value: string | null, text = value ?? ''): HTMLButtonElement {
  const btn = document.createElement('button');
  if (value !== null) btn.setAttribute('value', value);
  btn.textContent = text;
  return btn;
}

const segments = () => [...el().querySelectorAll('button')];

/** Names of the checked segments: one, whatever happens to the list. */
const checked = () =>
  page
    .getByRole('radio', { checked: true })
    .elements()
    .map((btn: Element) => btn.textContent?.trim());

/** Values carried by the `change` events fired from now on. */
function changes(): string[] {
  const values: string[] = [];
  el().addEventListener('change', (e) => values.push(e.value));
  return values;
}

const DAYS = `
  <l-segmented-control label="Period" value="7">
    <button value="7">7 days</button>
    <button value="30">30 days</button>
    <button value="90">90 days</button>
  </l-segmented-control>
`;

// ---------------------------------------------------------------------------
// The value names a segment
// ---------------------------------------------------------------------------

describe('Setting `value`', () => {
  it('never reads an unknown value as a position', async () => {
    await mount(DAYS);
    el().value = '1';
    await settle();
    expect(checked()).toEqual(['7 days']);
    expect(el().value).toBe('7');
  });

  it('accepts a number, as a framework may pass one', async () => {
    await mount(`
      <l-segmented-control label="Months" value="12">
        <button value="1">One</button>
        <button value="3">Three</button>
        <button value="12">Twelve</button>
      </l-segmented-control>
    `);
    (el() as { value: unknown }).value = 1;
    await settle();
    expect(checked()).toEqual(['One']);
  });

  it('keeps the selection when it is cleared', async () => {
    await mount(BASIC);
    (el() as { value: unknown }).value = null;
    await settle();
    expect(checked()).toEqual(['Board']);
    expect(el().value).toBe('board');
  });

  it('selects a segment whose value is empty', async () => {
    await mount(`
      <l-segmented-control label="Color" value="black">
        <button value="">All</button>
        <button value="black">Black</button>
      </l-segmented-control>
    `);
    el().value = '';
    await settle();
    expect(checked()).toEqual(['All']);
  });

  it('uses the index of a segment that has no value', async () => {
    await mount(`
      <l-segmented-control label="View" value="1">
        <button>List</button>
        <button>Board</button>
      </l-segmented-control>
    `);
    expect(checked()).toEqual(['Board']);
  });

  it('waits for a segment rendered later', async () => {
    await mount(BASIC);
    el().value = 'timeline';
    await settle();
    expect(checked()).toEqual(['Board']);
    el().append(newSegment('timeline', 'Timeline'));
    await settle();
    expect(checked()).toEqual(['Timeline']);
  });

  it('refuses a disabled segment', async () => {
    await mount(BASIC);
    segments()[0].disabled = true;
    await settle();
    el().value = 'list';
    await settle();
    expect(checked()).toEqual(['Board']);
    expect(el().value).toBe('board');
  });

  it('still selects a segment of a disabled control', async () => {
    await mount(BASIC);
    el().disabled = true;
    await settle();
    el().value = 'list';
    await settle();
    expect(checked()).toEqual(['List']);
  });
});

// ---------------------------------------------------------------------------
// Segments rendered by a framework
// ---------------------------------------------------------------------------

describe('Segments that change after the first render', () => {
  it('are picked up when they all arrive late', async () => {
    await mount('<l-segmented-control label="View" value="board"></l-segmented-control>');
    await new Promise((r) => setTimeout(r, 20));
    el().append(newSegment('list', 'List'));
    await settle();
    el().append(newSegment('board', 'Board'));
    await settle();
    expect(page.getByRole('radiogroup', { name: 'View' }).elements()).toHaveLength(1);
    expect(checked()).toEqual(['Board']);
  });

  it('let a late segment marked as selected take over from the default one', async () => {
    await mount('<l-segmented-control label="View"></l-segmented-control>');
    el().append(newSegment('list', 'List'));
    await settle();
    const board = newSegment('board', 'Board');
    board.setAttribute('aria-checked', 'true');
    el().append(board);
    await settle();
    expect(checked()).toEqual(['Board']);
  });

  it('report the segment that takes over from a removed one', async () => {
    await mount(`<form>${BASIC.replace('label', 'name="view" label')}</form>`);
    const values = changes();
    segments()[1].remove();
    await settle();
    expect(checked()).toEqual(['Calendar']);
    expect(values).toEqual(['calendar']);
    expect(new FormData(host.querySelector('form')!).get('view')).toBe('calendar');
  });

  it('keep the last one selected when only one is left', async () => {
    await mount(BASIC);
    segments()[1].remove();
    segments()[1].remove();
    await settle();
    expect(checked()).toEqual(['List']);
    expect(el().value).toBe('list');
  });

  it('do not move the selection when one is added before it', async () => {
    await mount(`
      <l-segmented-control label="View" value="1">
        <button>List</button>
        <button>Board</button>
      </l-segmented-control>
    `);
    const values = changes();
    el().prepend(newSegment(null, 'New'));
    await settle();
    expect(checked()).toEqual(['Board']);
    expect(values).toEqual([]);
  });

  it('are followed by value when a list without keys reuses its buttons', async () => {
    await mount(BASIC);
    ['board', 'list', 'calendar'].forEach((value, i) => {
      segments()[i].setAttribute('value', value);
      segments()[i].textContent = value;
    });
    await settle();
    expect(checked()).toEqual(['board']);
    expect(el().value).toBe('board');
  });

  it('get their own look when an icon gains a label', async () => {
    await mount(`
      <l-segmented-control label="Align">
        <button value="left" aria-label="Left"></button>
        <button value="right">Right</button>
      </l-segmented-control>
    `);
    expect(segments()[0].hasAttribute('data-icon-only')).toBe(true);
    segments()[0].textContent = 'Left';
    await settle();
    expect(segments()[0].hasAttribute('data-icon-only')).toBe(false);
  });
});

describe('An icon-only segment', () => {
  it('may be named by hidden text, a title or an image', async () => {
    const warnings: unknown[] = [];
    // oxlint-disable-next-line no-console
    const warn = console.warn;
    console.warn = (...args) => warnings.push(args[0]);
    try {
      await mount(`
        <l-segmented-control label="Align">
          <button value="a"><span class="l-visually-hidden">Left</span></button>
          <button value="b" title="Center"></button>
          <button value="c"><img alt="Right" /></button>
          <button value="d"><i></i></button>
        </l-segmented-control>
      `);
      await settle();
    } finally {
      console.warn = warn;
    }
    expect(segments().map((btn) => btn.hasAttribute('data-icon-only'))).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('#3');
  });
});

// ---------------------------------------------------------------------------
// Selection & events
// ---------------------------------------------------------------------------

describe('A person selecting a segment', () => {
  it('moves selection to a clicked segment', async () => {
    await mount(BASIC);
    await userEvent.click(radio('Calendar'));
    await settle();
    expect(radio('Calendar', { checked: true }).elements()).toHaveLength(1);
    expect(radio('Board', { checked: false }).elements()).toHaveLength(1);
  });

  it('emits a change event carrying the segment value and index', async () => {
    await mount(BASIC);
    const events: Array<{ value: string; index: number }> = [];
    el().addEventListener('change', (e) => events.push({ value: e.value, index: e.index }));
    await userEvent.click(radio('Calendar'));
    await settle();
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({ value: 'calendar', index: 2 });
  });

  it('reflects the selection on the host `value`', async () => {
    await mount(BASIC);
    await userEvent.click(radio('List'));
    await settle();
    expect(el().value).toBe('list');
  });

  it('does not emit when value is set programmatically', async () => {
    await mount(BASIC);
    let fired = false;
    el().addEventListener('change', () => (fired = true));
    el().value = 'list';
    await settle();
    expect(radio('List', { checked: true }).elements()).toHaveLength(1);
    expect(fired).toBe(false);
  });

  it('does not emit change when the already-selected segment is clicked', async () => {
    await mount(BASIC); // "Board" is selected (value="board")
    let count = 0;
    el().addEventListener('change', () => count++);
    await userEvent.click(radio('Board'));
    await settle();
    expect(count).toBe(0);
    expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Disabled segments
// ---------------------------------------------------------------------------

describe('A disabled segment', () => {
  // A native/aria-disabled control is non-actionable to a real user — trusted
  // clicks can't reach it — so the meaningful, user-observable guarantee is that
  // keyboard navigation skips over it.
  it('is skipped by arrow-key navigation (disabled)', async () => {
    await mount(`
      <l-segmented-control label="View" value="list">
        <button value="list">List</button>
        <button value="board" disabled>Board</button>
        <button value="calendar">Calendar</button>
      </l-segmented-control>
    `);
    await userEvent.click(radio('List'));
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(radio('Calendar', { checked: true }).elements()).toHaveLength(1);
  });

  // The `aria-disabled` spelling is what a consumer reaches for when it cannot
  // set the native attribute (a framework binding, a non-`button` element), so
  // it has to survive the upgrade — not just be understood by `_isDisabled`.
  it('is skipped by arrow-key navigation (aria-disabled)', async () => {
    await mount(`
      <l-segmented-control label="View" value="list">
        <button value="list">List</button>
        <button value="board" aria-disabled="true">Board</button>
        <button value="calendar">Calendar</button>
      </l-segmented-control>
    `);
    await userEvent.click(radio('List'));
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(radio('Calendar', { checked: true }).elements()).toHaveLength(1);
  });

  it('defaults to the first enabled segment when the default one is disabled', async () => {
    await mount(`
      <l-segmented-control label="View">
        <button value="list" disabled>List</button>
        <button value="board">Board</button>
      </l-segmented-control>
    `);
    expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
    expect(radio('List', { checked: false }).elements()).toHaveLength(1);
  });

  it('hands the selection over when it is disabled while selected', async () => {
    await mount(`<input aria-label="Before" />${BASIC}`);
    const values = changes();
    segments()[1].disabled = true;
    await settle();
    expect(checked()).toEqual(['Calendar']);
    expect(values).toEqual(['calendar']);
    await userEvent.click(page.getByRole('textbox', { name: 'Before' }));
    await userEvent.tab();
    expect(focused()).toBe('Calendar');
  });

  it('can be selected once it is enabled', async () => {
    await mount(BASIC.replace('value="calendar"', '$& aria-disabled="true"'));
    segments()[2].removeAttribute('aria-disabled');
    await settle();
    el().disabled = true;
    await settle();
    el().disabled = false;
    await settle();
    await userEvent.click(radio('Calendar'));
    await settle();
    expect(checked()).toEqual(['Calendar']);
  });

  it('is not selected with Space after a click put focus on it', async () => {
    await mount(BASIC);
    segments()[0].setAttribute('aria-disabled', 'true');
    await settle();
    await userEvent.click(radio('List'), { force: true });
    await userEvent.keyboard(' ');
    await settle();
    expect(checked()).toEqual(['Board']);
  });
});

// ---------------------------------------------------------------------------
// Whole-control disabled
// ---------------------------------------------------------------------------

describe('When the whole control is disabled', () => {
  const segment = (value: string) =>
    [...el().querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.getAttribute('value') === value,
    )!;

  it('marks every segment aria-disabled and out of the tab order', async () => {
    await mount(`
      <input aria-label="Before" />
      <l-segmented-control label="View" value="board" disabled>
        <button value="list">List</button>
        <button value="board">Board</button>
      </l-segmented-control>
      <input aria-label="After" />
    `);
    const radios = [...el().querySelectorAll<HTMLElement>('[role="radio"]')];
    expect(radios.every((r) => r.getAttribute('aria-disabled') === 'true')).toBe(true);
    await userEvent.click(page.getByRole('textbox', { name: 'Before' }));
    await userEvent.tab();
    expect(focused()).toBe('After');
  });

  it('takes Tab again, on the selected segment, when re-enabled', async () => {
    await mount(`
      <input aria-label="Before" />
      <l-segmented-control label="View" value="board" disabled>
        <button value="list">List</button>
        <button value="board">Board</button>
      </l-segmented-control>
    `);
    el().disabled = false;
    await settle();
    expect(segment('board').hasAttribute('aria-disabled')).toBe(false);
    await userEvent.click(page.getByRole('textbox', { name: 'Before' }));
    await userEvent.tab();
    expect(focused()).toBe('Board');
  });

  it('enables every segment of a copy', async () => {
    await mount(BASIC);
    el().disabled = true;
    await settle();
    const copy = el().cloneNode(true) as SegmentedControl;
    el().replaceWith(copy);
    await settle();
    copy.disabled = false;
    await settle();
    expect(page.getByRole('radio', { disabled: true }).elements()).toHaveLength(0);
  });

  it('leaves a segment the consumer disabled out of the re-enabled control', async () => {
    await mount(`
      <l-segmented-control label="View" value="board" disabled>
        <button value="list" aria-disabled="true">List</button>
        <button value="board">Board</button>
      </l-segmented-control>
    `);
    el().disabled = false;
    await settle();
    expect(segment('list').getAttribute('aria-disabled')).toBe('true');
    expect(segment('board').hasAttribute('aria-disabled')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Form participation (form-associated custom element)
// ---------------------------------------------------------------------------

describe('A segment added after the control is set up', () => {
  it('is reached and selected with the arrow keys', async () => {
    await mount(BASIC);
    const added = document.createElement('button');
    added.value = 'timeline';
    added.textContent = 'Timeline';
    el().append(added);
    await settle();
    await userEvent.click(radio('Calendar'));
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(radio('Timeline', { checked: true }).elements()).toHaveLength(1);
    expect(el().value).toBe('timeline');
  });

  it('keeps the default value a form reset restores', async () => {
    await mount(`<form>${BASIC}</form>`);
    // Chosen first: the segment added next must not turn it into the default.
    await userEvent.click(radio('List'));
    await settle();
    const added = document.createElement('button');
    added.textContent = 'Timeline';
    el().append(added);
    await settle();
    host.querySelector('form')!.reset();
    await settle();
    expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
  });

  it('keeps a whole-control disabled state out of the authored one', async () => {
    await mount(BASIC);
    el().disabled = true;
    await settle();
    el().append(Object.assign(document.createElement('button'), { textContent: 'Timeline' }));
    await settle();
    el().disabled = false;
    await settle();
    expect(page.getByRole('radio', { disabled: true }).elements()).toHaveLength(0);
  });
});

describe('As a form control', () => {
  it('submits the selected value under its name', async () => {
    await mount(`
      <form>
        <l-segmented-control name="metric" label="Metric" value="cost">
          <button value="volume">Volume</button>
          <button value="cost">Cost</button>
        </l-segmented-control>
      </form>
    `);
    const form = host.querySelector('form')!;
    expect(new FormData(form).get('metric')).toBe('cost');

    await userEvent.click(radio('Volume'));
    await settle();
    expect(new FormData(form).get('metric')).toBe('volume');
  });

  it('restores the default selection on form reset', async () => {
    await mount(`
      <form>
        <l-segmented-control name="metric" label="Metric" value="cost">
          <button value="volume">Volume</button>
          <button value="cost">Cost</button>
        </l-segmented-control>
        <button type="reset">Reset</button>
      </form>
    `);
    const form = host.querySelector('form')!;
    await userEvent.click(radio('Volume'));
    await settle();
    expect(new FormData(form).get('metric')).toBe('volume');

    form.reset();
    await settle();
    expect(radio('Cost', { checked: true }).elements()).toHaveLength(1);
    expect(new FormData(form).get('metric')).toBe('cost');
  });

  it('restores the same default after being moved in the page', async () => {
    await mount(`<form>${BASIC}<div></div></form>`);
    await userEvent.click(radio('List'));
    await settle();
    host.querySelector('form div')!.append(el());
    await settle();
    host.querySelector('form')!.reset();
    await settle();
    expect(checked()).toEqual(['Board']);
  });

  it('is excluded from submission when disabled', async () => {
    await mount(`
      <form>
        <l-segmented-control name="metric" label="Metric" value="cost" disabled>
          <button value="volume">Volume</button>
          <button value="cost">Cost</button>
        </l-segmented-control>
      </form>
    `);
    const form = host.querySelector('form')!;
    expect(new FormData(form).get('metric')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Accessibility (WAI-ARIA APG: Radio Group)
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes a named radiogroup of radios (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(BASIC);
      expect(page.getByRole('radiogroup', { name: 'View' }).elements()).toHaveLength(1);
      expect(page.getByRole('radio').elements()).toHaveLength(3);
    });

    it('takes its name from a visible label through aria-labelledby (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`
        <span id="view-label">Layout</span>
        <l-segmented-control aria-labelledby="view-label" value="list">
          <button value="list">List</button>
          <button value="board">Board</button>
        </l-segmented-control>
      `);
      expect(page.getByRole('radiogroup', { name: 'Layout' }).elements()).toHaveLength(1);
    });

    it('exposes every segment of a disabled control as disabled (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`
        <l-segmented-control label="View" value="board" disabled>
          <button value="list">List</button>
          <button value="board">Board</button>
        </l-segmented-control>
      `);
      expect(page.getByRole('radio', { disabled: true }).elements()).toHaveLength(2);
    });

    it('marks exactly one radio checked (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(BASIC);
      expect(page.getByRole('radio', { checked: true }).elements()).toHaveLength(1);
    });
  });

  describe('Keyboard interaction (APG radio group)', () => {
    it('ArrowRight selects and focuses the next segment (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('List'));
      await settle();
      const changed = waitForEvent(el(), 'change');
      await userEvent.keyboard('{ArrowRight}');
      await changed;
      await settle();
      expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
    });

    it('ArrowLeft selects the previous segment (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('Calendar'));
      await settle();
      const changed = waitForEvent(el(), 'change');
      await userEvent.keyboard('{ArrowLeft}');
      await changed;
      await settle();
      expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
    });

    it('ArrowDown / ArrowUp move like Right / Left (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('List'));
      await settle();
      await userEvent.keyboard('{ArrowDown}');
      await settle();
      expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      expect(radio('List', { checked: true }).elements()).toHaveLength(1);
    });

    it('arrow navigation wraps at the ends (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('Calendar'));
      await settle();
      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(radio('List', { checked: true }).elements()).toHaveLength(1);
      await userEvent.keyboard('{ArrowLeft}');
      await settle();
      expect(radio('Calendar', { checked: true }).elements()).toHaveLength(1);
    });

    it('Home selects the first, End the last (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('Board'));
      await settle();
      await userEvent.keyboard('{End}');
      await settle();
      expect(radio('Calendar', { checked: true }).elements()).toHaveLength(1);
      await userEvent.keyboard('{Home}');
      await settle();
      expect(radio('List', { checked: true }).elements()).toHaveLength(1);
    });

    it('moves with an arrow key while Shift is held, in every browser (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('List'));
      await settle();
      await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
      await settle();
      expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
      expect(focused()).toBe('Board');
    });

    it('leaves Alt, Ctrl and Meta with an arrow to the browser (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('Board'));
      // Dispatched: a real one would run the browser's own shortcut.
      for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
        const key = new KeyboardEvent('keydown', {
          key: 'ArrowLeft',
          bubbles: true,
          cancelable: true,
          [modifier]: true,
        });
        document.activeElement!.dispatchEvent(key);
        expect(key.defaultPrevented).toBe(false);
      }
      await settle();
      expect(checked()).toEqual(['Board']);
    });

    // Shift: the browser's focusgroup leaves it to the element, so this runs the
    // element's own key handling in every browser.
    for (const keys of ['{ArrowRight}', '{Shift>}{ArrowRight}{/Shift}']) {
      it(`moves to the segment on the right in a right-to-left page with ${keys} (WCAG 2.1.1 / RGAA 7.3)`, async () => {
        await mount(`<div dir="rtl">${BASIC}</div>`);
        await userEvent.click(radio('Board'));
        await userEvent.keyboard(keys);
        await settle();
        expect(checked()).toEqual(['List']);
      });
    }

    it('Space checks the focused segment (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('Board'));
      el().value = 'list';
      await settle();
      await userEvent.keyboard(' ');
      await settle();
      expect(checked()).toEqual(['Board']);
    });

    it('answers an arrow keydown dispatched by a script', async () => {
      await mount(BASIC);
      await userEvent.click(radio('List'));
      await settle();
      // The one exception to "userEvent only": what is tested here IS a
      // script-dispatched keydown (a consumer's test, a shortcut library),
      // which the browser's focusgroup ignores and the element must answer.
      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await settle();
      expect(radio('Board', { checked: true }).elements()).toHaveLength(1);
      expect(focused()).toBe('Board');
    });
  });

  describe('In a form', () => {
    it('choosing a segment does not submit the form (WCAG 3.2.2 / RGAA 7.4)', async () => {
      await mount(`
        <form>
          <l-segmented-control name="metric" label="Metric" value="cost">
            <button value="volume">Volume</button>
            <button value="cost">Cost</button>
          </l-segmented-control>
        </form>
      `);
      let submitted = 0;
      host.querySelector('form')!.addEventListener('submit', (e) => {
        e.preventDefault();
        submitted++;
      });

      await userEvent.click(radio('Volume'));
      await settle();

      expect(radio('Volume', { checked: true }).elements()).toHaveLength(1);
      expect(submitted).toBe(0);
    });
  });

  describe('Focus management', () => {
    const FRAMED = `<input aria-label="Before" />${BASIC}<input aria-label="After" />`;

    it('is a single Tab stop, entered on the selected segment (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FRAMED);
      await userEvent.click(page.getByRole('textbox', { name: 'Before' }));
      await userEvent.tab();
      expect(focused()).toBe('Board');
      await userEvent.tab();
      expect(focused()).toBe('After');
      await userEvent.tab({ shift: true });
      expect(focused()).toBe('Board');
    });

    it('enters on the segment selected by the arrow keys (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FRAMED);
      await userEvent.click(radio('List'));
      await settle();
      await userEvent.keyboard('{End}');
      await settle();
      await userEvent.tab();
      expect(focused()).toBe('After');
      await userEvent.tab({ shift: true });
      expect(focused()).toBe('Calendar');
    });

    it('enters on the segment a script selected, not the last focused one (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FRAMED);
      await userEvent.click(radio('List'));
      await settle();
      el().value = 'calendar';
      await settle();
      await userEvent.click(page.getByRole('textbox', { name: 'Before' }));
      await userEvent.tab();
      expect(focused()).toBe('Calendar');
    });

    it('skips a disabled segment when Tab enters (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`
        <input aria-label="Before" />
        <l-segmented-control label="View">
          <button value="list" aria-disabled="true">List</button>
          <button value="board">Board</button>
        </l-segmented-control>
      `);
      await userEvent.click(page.getByRole('textbox', { name: 'Before' }));
      await userEvent.tab();
      expect(focused()).toBe('Board');
    });

    it('clicking a segment moves focus to it (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(BASIC);
      await userEvent.click(radio('Calendar'));
      await settle();
      expect(focused()).toBe('Calendar');
    });
  });
});
