import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/elements/tabs/index.js';
import type { Tabs } from '../../src/elements/tabs/tabs.js';
import { emulateForcedColors, emulateMoreContrast, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// `tabs.browser.test.ts` loads no stylesheet, so it cannot see what marks the
// selected tab on screen. This suite loads the tokens and both skins and
// asserts what is painted: the indicator, the focus ring, and what is left of
// them under the system's reduced-motion and forced-colors settings.
import '../../src/css/tokens.css';
import '../../src/elements/tabs/line.css';
import '../../src/elements/tabs/enclosed.css';

let host: HTMLElement;

const INDICATOR_TRANSITION_MS = 150;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
  await emulateMoreContrast(false);
});

type Variant = 'line' | 'enclosed';

const markup = (variant: Variant, attrs = '') => `
  <l-tabs variant="${variant}" ${attrs}>
    <div>
      <button>Account</button>
      <button>Billing</button>
    </div>
    <div>Account settings</div>
    <div>Billing details</div>
  </l-tabs>
`;

async function mount(variant: Variant, attrs = ''): Promise<void> {
  await mountHtml(markup(variant, attrs));
}

async function mountHtml(html: string): Promise<void> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-tabs');
  const tabs = host.querySelector<Tabs & { updateComplete: Promise<unknown> }>('l-tabs');
  if (tabs) await tabs.updateComplete;
}

/** Lets the indicator finish its slide before it is measured. */
const slide = () => new Promise((r) => setTimeout(r, INDICATOR_TRANSITION_MS * 2));

const tablist = () => host.querySelector<HTMLElement>('[role="tablist"]')!;
const indicatorEl = () => host.querySelector<HTMLElement>('.l-tabs-indicator')!;
const indicator = () => getComputedStyle(indicatorEl());
const box = (el: Element) => el.getBoundingClientRect();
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

  it('draws a raised pill over the selected tab in the enclosed variant (WCAG 1.4.1 / RGAA 3.1)', async () => {
    await mount('enclosed');
    const pill = box(indicatorEl());
    const target = box(tab('Account'));

    expect(pill.left).toBeCloseTo(target.left, 0);
    expect(pill.top).toBeCloseTo(target.top, 0);
    expect(pill.width).toBeCloseTo(target.width, 0);
    expect(pill.height).toBeCloseTo(target.height, 0);
    expect(indicator().backgroundColor).not.toBe(TRANSPARENT);
    expect(indicator().boxShadow).not.toBe('none');
    // Its thin edge. The 3:1 ring is for `prefers-contrast: more`.
    expect(indicator().boxShadow).toContain('inset');
  });

  it('marks the selected tab of a vertical tablist on the side of the panels (WCAG 1.4.1 / RGAA 3.1)', async () => {
    await mount('line', 'orientation="vertical"');
    const bar = box(indicatorEl());
    const target = box(tab('Account'));

    expect(bar.width).toBe(2);
    expect(bar.top).toBeCloseTo(target.top, 0);
    expect(bar.height).toBeCloseTo(target.height, 0);
    expect(bar.right).toBeCloseTo(box(tablist()).right, 0);
  });

  it('draws the indicator before the script runs, without a variant too', async () => {
    host = document.createElement('div');
    host.innerHTML = markup('line');
    document.body.append(host);
    // What the page holds before the upgrade: no role, no span, no reflected
    // attribute. The element is already defined here, so undo what it wrote.
    host.querySelector('l-tabs')!.removeAttribute('variant');
    indicatorEl().remove();
    tablist().removeAttribute('role');
    const list = host.querySelector('l-tabs > div')!;
    const bar = getComputedStyle(list, '::before');

    expect(bar.height).toBe('2px');
    expect(parseFloat(bar.width)).toBeCloseTo(
      box(list.querySelector('[aria-selected="true"]')!).width,
      0,
    );
  });

  it('follows the selected tab when a label before it grows', async () => {
    await mount('line', 'active="1"');
    const before = box(indicatorEl()).left;
    tab('Account').textContent = 'Account and preferences';
    await slide();

    expect(box(indicatorEl()).left).toBeGreaterThan(before);
    expect(box(indicatorEl()).left).toBeCloseTo(box(tab('Billing')).left, 0);
  });
});

/** WCAG contrast ratio of two CSS colors, measured on painted pixels. */
function contrast(a: string, b: string): number {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const luminance = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [red, green, blue] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) =>
      v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** What a color token computes to inside the example. */
function token(name: string): string {
  const probe = document.createElement('i');
  probe.style.color = `var(${name})`;
  host.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

describe.each(['light', 'dark'])(
  'The selected tab stands out in %s (WCAG 1.4.11 / RGAA 3.3)',
  (scheme: string) => {
    afterEach(() => document.documentElement.style.removeProperty('color-scheme'));

    it('underlines it at 3:1 or more on the page', async () => {
      document.documentElement.style.colorScheme = scheme;
      await mount('line');
      expect(
        contrast(indicator().backgroundColor, token('--l-color-bg-surface')),
      ).toBeGreaterThanOrEqual(3);
    });

    // Playwright's Firefox reports the emulated contrast to `matchMedia` but does
    // not apply it to the stylesheets already in the page.
    it.skipIf(server.browser === 'firefox')(
      'rings its pill at 3:1 or more on the track when more contrast is asked for',
      async () => {
        document.documentElement.style.colorScheme = scheme;
        await mount('enclosed');
        await emulateMoreContrast(true);
        // The ring replaces the soft edge and its 3px blur.
        await expect.poll(() => indicator().boxShadow).not.toContain('3px');
        const ring = indicator().boxShadow.match(/[a-z]+\([^)]*\)/)![0];
        const track = getComputedStyle(tablist()).backgroundColor;
        expect(contrast(ring, track)).toBeGreaterThanOrEqual(3);
      },
    );
  },
);

describe('The tabs fit the room they get', () => {
  it('keeps the width of the enclosed tablist whatever panel is open', async () => {
    // A flex row shrinks l-tabs to its content, so the open panel sizes it.
    await mountHtml(`
      <div style="display: flex">
        <l-tabs variant="enclosed">
          <div><button>One</button><button>Two</button></div>
          <div>A panel much wider than the two tabs above it</div>
          <div>Short</div>
        </l-tabs>
      </div>
    `);
    const width = box(tablist()).width;
    expect(box(page.getByRole('tabpanel').element()).width).toBeGreaterThan(width);

    tab('Two').click();
    await slide();
    expect(box(tablist()).width).toBeCloseTo(width, 0);
  });

  it('still stretches the enclosed tablist with full-width', async () => {
    await mountHtml(`<div style="width: 400px">${markup('enclosed', 'full-width')}</div>`);
    expect(box(tablist()).width).toBe(400);
  });

  const many = (attrs = '') => `
    <div style="width: 320px">
      <l-tabs ${attrs}>
        <div>${Array.from({ length: 8 }, (_, i) => `<button>Section ${i + 1}</button>`).join('')}</div>
        ${'<div>Content</div>'.repeat(8)}
      </l-tabs>
    </div>
  `;

  it.each(['line', 'enclosed'])(
    'scrolls the %s tablist instead of widening the page (WCAG 1.4.10 / RGAA 10.11)',
    async (variant: string) => {
      await mountHtml(many(`variant="${variant}"`));

      expect(box(tablist()).width).toBe(320);
      expect(tablist().scrollWidth).toBeGreaterThan(320);
      expect(tablist().scrollHeight).toBe(tablist().clientHeight);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    },
  );

  it('brings the selected tab into view, on load and when the app changes it', async () => {
    await mountHtml(many('active="7"'));
    const inView = (name: string) => {
      const [t, l] = [box(tab(name)), box(tablist())];
      return t.left >= l.left - 1 && t.right <= l.right + 1;
    };
    expect(inView('Section 8')).toBe(true);

    host.querySelector<Tabs>('l-tabs')!.active = '0';
    await slide();
    expect(inView('Section 1')).toBe(true);
  });

  it('brings the selected tab into view when the tabs are shown later', async () => {
    await mountHtml(`<div hidden>${many('active="7"')}</div>`);
    expect(tablist().scrollLeft).toBe(0);
    host.firstElementChild!.removeAttribute('hidden');
    await slide();
    expect(box(tab('Section 8')).right).toBeLessThanOrEqual(box(tablist()).right + 1);
  });

  it('leaves the scroll position alone when another tab changes', async () => {
    await mountHtml(many());
    tablist().scrollLeft = 80;
    tab('Section 5').setAttribute('disabled', '');
    tablist().insertAdjacentHTML('beforeend', '<button>Section 9</button>');
    await slide();
    expect(tablist().scrollLeft).toBe(80);
  });

  it('is entered on the selected tab, not on the box that scrolls (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mountHtml(`<button>Before</button>${many()}`);
    host.querySelector('button')!.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(tab('Section 1'));
  });

  it('keeps the vertical bar on the side of the panels without a track', async () => {
    await mount('line', 'orientation="vertical" style="--track-thickness: 0"');
    expect(box(indicatorEl()).right).toBeCloseTo(box(tablist()).right, 0);
  });

  it('stacks a vertical tablist beside the open panel', async () => {
    await mount('line', 'orientation="vertical"');
    const panel = page.getByRole('tabpanel').element();

    expect(box(tab('Billing')).top).toBeGreaterThanOrEqual(box(tab('Account')).bottom);
    expect(box(panel).left).toBeGreaterThanOrEqual(box(tablist()).right);
    expect(box(panel).top).toBeCloseTo(box(tablist()).top, 0);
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
    expect(indicator().transitionDuration).toBe('0.15s');

    await emulateReducedMotion(true);

    expect(indicator().transitionDuration).toBe('0s');
    // The label and the hover fill only fade from one color to the other.
    expect(getComputedStyle(tab('Account')).transitionProperty).toBe('color');
    expect(getComputedStyle(tab('Account'), '::after').transitionProperty).toBe('background-color');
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
      // Without it the browser paints a Canvas box between the pill and the text.
      expect(getComputedStyle(tab('Account')).forcedColorAdjust).toBe('none');
      expect(getComputedStyle(tab('Billing')).color).not.toBe(systemColor('HighlightText'));
    },
  );
});
