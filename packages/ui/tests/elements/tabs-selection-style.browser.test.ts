import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/tabs/index.js';
import type { Tabs } from '../../src/html/elements/tabs/tabs.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// `tabs.browser.test.ts` loads no stylesheet, so it cannot see what marks the
// selected tab on screen. This suite loads the tokens and both skins and
// asserts what is painted: the indicator, the focus ring, and what is left of
// them under the system's reduced-motion and forced-colors settings.
import '../../src/css/tokens.css';
import '../../src/css/elements/tabs/line.css';
import '../../src/css/elements/tabs/enclosed.css';

let host: HTMLElement;

const INDICATOR_TRANSITION_MS = 150;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
});

const markup = (variant: 'line' | 'enclosed') => `
  <l-tabs variant="${variant}">
    <div>
      <button>Account</button>
      <button>Billing</button>
    </div>
    <div>Account settings</div>
    <div>Billing details</div>
  </l-tabs>
`;

async function mount(variant: 'line' | 'enclosed'): Promise<void> {
  host = document.createElement('div');
  host.innerHTML = markup(variant);
  document.body.append(host);
  await customElements.whenDefined('l-tabs');
  const tabs = host.querySelector<Tabs & { updateComplete: Promise<unknown> }>('l-tabs');
  if (tabs) await tabs.updateComplete;
  // The indicator grows from 0 to the tab's width over 150ms on mount.
  await new Promise((r) => setTimeout(r, INDICATOR_TRANSITION_MS * 2));
}

const tablist = () => host.querySelector<HTMLElement>('[role="tablist"]')!;
const indicator = () => getComputedStyle(tablist(), '::before');
const tab = (name: string) => page.getByRole('tab', { name }).element() as HTMLElement;

/** What a system color keyword resolves to right now. */
function systemColor(keyword: string): string {
  const probe = document.createElement('span');
  probe.style.color = keyword;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

describe('The selected tab is marked by more than its text color', () => {
  it('draws a 2px underline as wide as the selected tab in the line variant (WCAG 1.4.1 / RGAA 3.1)', async () => {
    await mount('line');
    const bar = indicator();

    expect(bar.height).toBe('2px');
    // Polled: on a busy machine the bar is still growing after the wait of `mount`.
    await expect
      .poll(() => parseFloat(indicator().width))
      .toBeCloseTo(tab('Account').offsetWidth, 0);
    expect(bar.backgroundColor).not.toBe(TRANSPARENT);
  });

  it('draws a raised pill behind the selected tab in the enclosed variant (WCAG 1.4.1 / RGAA 3.1)', async () => {
    await mount('enclosed');
    // Polled: the pill is sized from a measure of the tab once layout settles.
    await expect
      .poll(() => Math.round(parseFloat(indicator().width)))
      .toBe(Math.round(tab('Account').offsetWidth));
    const pill = indicator();

    expect(pill.backgroundColor).not.toBe(getComputedStyle(tablist()).backgroundColor);
    expect(pill.boxShadow).not.toBe('none');
  });
});

describe('A keyboard user sees which tab or panel has focus', () => {
  it('rings the focused tab inside its box (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount('line');
    await tabInto(host);
    const style = getComputedStyle(tab('Account'));

    expect(document.activeElement).toBe(tab('Account'));
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
    expect(style.outlineOffset).toBe('-2px');
  });

  it('rings a panel that takes focus itself (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount('line');
    await userEvent.tab();
    await userEvent.tab();
    const panel = page.getByRole('tabpanel', { name: 'Account' }).element();
    const style = getComputedStyle(panel);

    expect(document.activeElement).toBe(panel);
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
  });
});

describe('l-tabs honours the system display settings', () => {
  it('moves the indicator without a transition under reduced motion (WCAG 2.3.3)', async () => {
    await mount('line');
    expect(indicator().transitionDuration).toBe('0.15s, 0.15s');

    await emulateReducedMotion(true);

    expect(indicator().transitionDuration).toBe('0s, 0s');
    expect(getComputedStyle(tab('Account')).transitionDuration).toBe('0s');
    expect(getComputedStyle(tab('Account'), '::after').transitionDuration).toBe('0s');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps the underline in forced colors, painted in the selection color (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      await mount('line');

      expect(indicator().backgroundColor).toBe(systemColor('Highlight'));
    },
  );

  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps the pill in forced colors, with a readable label on it (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      await mount('enclosed');

      expect(indicator().backgroundColor).toBe(systemColor('Highlight'));
      expect(getComputedStyle(tab('Account')).color).toBe(systemColor('HighlightText'));
      expect(getComputedStyle(tab('Billing')).color).not.toBe(systemColor('HighlightText'));
    },
  );
});
