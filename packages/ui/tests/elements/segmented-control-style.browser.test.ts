import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/segmented-control/index.js';
import type { SegmentedControl } from '../../src/html/elements/segmented-control/segmented-control.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';

// `segmented-control.browser.test.ts` loads no stylesheet, so it cannot see
// what marks the selected segment on screen. This suite loads the tokens and
// the skin and asserts what is painted: the pill, the focus ring, and what is
// left of them under the system's reduced-motion and forced-colors settings.
import '../../src/css/tokens.css';
import '../../src/css/elements/segmented-control.css';

let host: HTMLElement;

const PILL_TRANSITION_MS = 150;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
});

async function mount(): Promise<void> {
  host = document.createElement('div');
  host.innerHTML = `
    <l-segmented-control label="View" value="list">
      <button value="list">List</button>
      <button value="board">Board</button>
    </l-segmented-control>`;
  document.body.append(host);
  await customElements.whenDefined('l-segmented-control');
  const el = host.querySelector<SegmentedControl & { updateComplete: Promise<unknown> }>(
    'l-segmented-control',
  );
  if (el) await el.updateComplete;
  // The pill grows from 0 to the segment's width over 150ms on mount.
  await new Promise((r) => setTimeout(r, PILL_TRANSITION_MS * 2));
}

const control = () => host.querySelector<HTMLElement>('l-segmented-control')!;
const pill = () => getComputedStyle(control(), '::before');
const segment = (name: string) => page.getByRole('radio', { name }).element() as HTMLElement;

/** What a system color keyword resolves to right now. */
function systemColor(keyword: string): string {
  const probe = document.createElement('span');
  probe.style.color = keyword;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

describe('The selected segment is marked by more than its text color', () => {
  it('draws a raised pill behind the selected segment (WCAG 1.4.1 / RGAA 3.1)', async () => {
    await mount();

    // Polled: the pill is sized from a measure of the segment once layout settles.
    await expect
      .poll(() => Math.round(parseFloat(pill().width)))
      .toBe(Math.round(segment('List').offsetWidth));
    expect(pill().backgroundColor).not.toBe(getComputedStyle(control()).backgroundColor);
    expect(pill().boxShadow).not.toBe('none');
  });
});

describe('A keyboard user sees which segment has focus', () => {
  it('rings the focused segment inside its box (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount();
    await userEvent.tab();
    const style = getComputedStyle(segment('List'));

    expect(document.activeElement).toBe(segment('List'));
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
    expect(style.outlineOffset).toBe('-2px');
  });
});

describe('l-segmented-control honours the system display settings', () => {
  it('moves the pill without a transition under reduced motion (WCAG 2.3.3)', async () => {
    await mount();
    expect(pill().transitionDuration).toBe('0.15s, 0.15s');

    await emulateReducedMotion(true);

    expect(pill().transitionDuration).toBe('0s');
    expect(getComputedStyle(segment('List')).transitionDuration).toBe('0s');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps the pill in forced colors, with a readable label on it (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      await mount();

      expect(pill().backgroundColor).toBe(systemColor('Highlight'));
      expect(getComputedStyle(segment('List')).color).toBe(systemColor('HighlightText'));
      expect(getComputedStyle(segment('Board')).color).not.toBe(systemColor('HighlightText'));
    },
  );
});
