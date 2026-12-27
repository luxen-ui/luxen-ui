import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import { emulateForcedColors, emulateMoreContrast, emulateReducedMotion } from './support/media.js';
import { tabInto } from './support/user-event.js';

// What `l-tab-nav` draws is a computed style. This suite loads the tokens and
// the stylesheet, not the element's script, and asserts where the indicator
// sits — before the script runs (the list draws it) and after (the span the
// script inserts) —
// the one cue of the current link that is not a text color — and what is left
// of it under the system's display settings. The slide itself
// is in `indicator-slide-style.browser.test.ts`.
import '../../src/css/tokens.css';
import '../../src/elements/tab-nav/tab-nav.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
  await emulateMoreContrast(false);
});

interface Options {
  variant?: 'enclosed';
  /** The markup before the script runs: no indicator span, the list draws it. */
  withoutSpan?: boolean;
  current?: string | null;
  dir?: 'rtl';
  /** Keep the transition (the other tests read settled positions). */
  animated?: boolean;
}

const LINKS = ['Profile', 'Security', 'Notifications'];

function navMarkup({ variant, withoutSpan, current = 'Profile', dir, animated }: Options = {}) {
  const attrs = [
    'aria-label="Account"',
    dir ? `dir="${dir}"` : '',
    animated ? '' : 'style="--duration: 0ms"',
  ].join(' ');
  const items = LINKS.map(
    (name) =>
      `<li><a href="#${name.toLowerCase()}"${name === current ? ' aria-current="page"' : ''}>${name}</a></li>`,
  ).join('');
  const span = withoutSpan ? '' : '<span class="l-tab-nav-indicator" aria-hidden="true"></span>';
  return `<l-tab-nav${variant ? ` variant="${variant}"` : ''}><nav ${attrs}><ul>${items}</ul>${span}</nav></l-tab-nav>`;
}

function mount(...navs: Options[]): void {
  host = document.createElement('div');
  host.innerHTML = navs.map(navMarkup).join('');
  document.body.append(host);
}

const navs = () => [...host.querySelectorAll<HTMLElement>('l-tab-nav > nav')];
const link = (name: string, nav = navs()[0]) =>
  [...nav.querySelectorAll('a')].find((a) => a.textContent === name)!;

/** The indicator's box: the span when the markup has one, else `ul::before`. */
function indicatorRect(nav = navs()[0]) {
  const span = nav.querySelector<HTMLElement>('.l-tab-nav-indicator');
  if (span) return span.getBoundingClientRect();
  // A pseudo-element has no box to measure: derive it from its computed insets.
  const style = getComputedStyle(nav.querySelector('ul')!, '::before');
  const navRect = nav.getBoundingClientRect();
  const left = navRect.left + parseFloat(style.left);
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  const top = navRect.top + parseFloat(style.top);
  return { left, right: left + width, width, top, bottom: top + height, height };
}

function indicatorStyle(nav = navs()[0]) {
  const span = nav.querySelector<HTMLElement>('.l-tab-nav-indicator');
  return span ? getComputedStyle(span) : getComputedStyle(nav.querySelector('ul')!, '::before');
}

/** Moves `aria-current`, as a client-side router does on navigation. */
function navigate(to: string, nav = navs()[0]): void {
  nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
  link(to, nav).setAttribute('aria-current', 'page');
}

/** What a system color keyword resolves to right now. */
function systemColor(keyword: string): string {
  const probe = document.createElement('span');
  probe.style.color = keyword;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

/** WCAG contrast ratio of two opaque colors, in any CSS notation. */
function contrast(a: string, b: string): number {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const luminance = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, bl] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

function expectUnder(name: string, nav = navs()[0]): void {
  const bar = indicatorRect(nav);
  const target = link(name, nav).getBoundingClientRect();
  expect(bar.left).toBeCloseTo(target.left, 0);
  expect(bar.width).toBeCloseTo(target.width, 0);
}

describe('The current link is marked by more than its text color', () => {
  it('draws a 2px underline as wide as the current link, on its bottom edge (WCAG 1.4.1 / RGAA 3.1)', () => {
    mount({});
    const bar = indicatorRect();

    expectUnder('Profile');
    expect(bar.height).toBe(2);
    expect(bar.bottom).toBeCloseTo(link('Profile').getBoundingClientRect().bottom, 0);
    expect(indicatorStyle().backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  it('draws a raised pill over the whole current link in the enclosed variant (WCAG 1.4.1 / RGAA 3.1)', () => {
    mount({ variant: 'enclosed', current: 'Security' });
    const pill = indicatorRect();
    const target = link('Security').getBoundingClientRect();

    expectUnder('Security');
    expect(pill.top).toBeCloseTo(target.top, 0);
    expect(pill.height).toBeCloseTo(target.height, 0);
    expect(indicatorStyle().boxShadow).not.toBe('none');
    // Its thin edge. The 3:1 ring is for `prefers-contrast: more`.
    expect(indicatorStyle().boxShadow).toContain('inset');
  });

  // Playwright's Firefox reports the emulated contrast to `matchMedia` but does
  // not apply it to the stylesheets already in the page.
  it.skipIf(server.browser === 'firefox').each(['light', 'dark'])(
    'rings the enclosed pill at 3:1 against the rail in the %s theme when more contrast is asked for (WCAG 1.4.11 / RGAA 3.3)',
    async (scheme: string) => {
      mount({ variant: 'enclosed' });
      host.style.colorScheme = scheme;
      await emulateMoreContrast(true);
      // The ring replaces the soft edge and its 3px blur.
      await expect.poll(() => indicatorStyle().boxShadow).not.toContain('3px');
      const ring = indicatorStyle().boxShadow.match(/^(.+?\)) 0px 0px 0px 1px inset/)![1];
      const rail = getComputedStyle(navs()[0].querySelector('ul')!).backgroundColor;

      expect(contrast(ring, rail)).toBeGreaterThanOrEqual(3);
    },
  );

  it.each([undefined, 'enclosed'] as const)(
    'paints the indicator with `--indicator-color` (variant: %s)',
    (variant?: 'enclosed') => {
      mount({ variant });
      host
        .querySelector<HTMLElement>('l-tab-nav')!
        .style.setProperty('--indicator-color', 'rgb(1, 2, 3)');

      expect(indicatorStyle().backgroundColor).toBe('rgb(1, 2, 3)');
    },
  );

  it('keeps the pill clear of the hover fill, which would grey it out', async () => {
    mount({ variant: 'enclosed' });
    await page.getByRole('link', { name: 'Security' }).hover();
    expect(getComputedStyle(link('Security'), '::after').backgroundColor).not.toBe(
      'rgba(0, 0, 0, 0)',
    );

    await page.getByRole('link', { name: 'Profile' }).hover();

    expect(getComputedStyle(link('Profile'), '::after').backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('draws the same indicator before the script inserts the span', () => {
    mount({ withoutSpan: true, current: 'Security' });

    expectUnder('Security');
    expect(indicatorRect().height).toBe(2);
  });

  it('draws one indicator only when the span is there', () => {
    mount({});

    expect(indicatorRect().width).toBeGreaterThan(0);
    expect(getComputedStyle(navs()[0].querySelector('ul')!, '::before').content).toBe('none');
  });
});

describe('The indicator follows `aria-current`', () => {
  it('moves under the link that becomes current', () => {
    mount({});
    navigate('Notifications');

    expectUnder('Notifications');
  });

  it('moves the same way before the script inserts the span', () => {
    mount({ withoutSpan: true });
    navigate('Notifications');

    expectUnder('Notifications');
  });

  it('shrinks to nothing when no link is current, as in-page links before any scroll', () => {
    mount({});
    expect(indicatorRect().width).toBeGreaterThan(0);

    link('Profile').removeAttribute('aria-current');

    expect(indicatorRect().width).toBe(0);
  });

  it('draws nothing in the enclosed variant when no link is current', () => {
    mount({ variant: 'enclosed' });
    expect(indicatorRect().height).toBeGreaterThan(0);

    link('Profile').removeAttribute('aria-current');
    const pill = indicatorRect();

    expect(pill.width * pill.height).toBe(0);
  });

  it('ignores `aria-current="false"`', () => {
    mount({});
    expect(indicatorRect().width).toBeGreaterThan(0);

    link('Profile').setAttribute('aria-current', 'false');

    expect(indicatorRect().width).toBe(0);
  });

  it('keeps each nav on its own current link', () => {
    mount({ current: 'Profile' }, { current: 'Notifications' });

    expectUnder('Profile', navs()[0]);
    expectUnder('Notifications', navs()[1]);
  });

  it('sits under the current link in a right-to-left nav', () => {
    mount({ dir: 'rtl', current: 'Security' });

    expectUnder('Security');
    // Right to left: the first link is on the right.
    expect(link('Profile').getBoundingClientRect().left).toBeGreaterThan(
      link('Security').getBoundingClientRect().left,
    );
  });

  it('scrolls with the links when the row is wider than the nav', () => {
    mount({ current: 'Notifications' });
    navs()[0].style.inlineSize = '8rem';
    navs()[0].scrollLeft = 60;

    expect(navs()[0].scrollLeft).toBe(60);
    expectUnder('Notifications');
  });
});

describe('A keyboard user sees which link has focus', () => {
  it('rings the focused link inside its box, so the scroller does not clip it (WCAG 2.4.7 / RGAA 10.7)', async () => {
    mount({});
    await tabInto(host);
    const style = getComputedStyle(link('Profile'));

    expect(document.activeElement).toBe(link('Profile'));
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
    expect(style.outlineOffset).toBe('-2px');
  });
});

describe('Every link is a large enough target', () => {
  it('makes each link at least 24px tall (WCAG 2.5.8)', () => {
    mount({ variant: 'enclosed' });

    for (const name of LINKS) {
      expect(link(name).getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    }
  });
});

describe('A long row keeps to its own box', () => {
  it('scrolls inside the nav without making the page wider (WCAG 1.4.10 / RGAA 10.11)', () => {
    mount({});
    host.style.inlineSize = '8rem';

    expect(navs()[0].scrollWidth).toBeGreaterThan(navs()[0].clientWidth);
    expect(host.scrollWidth).toBe(host.clientWidth);
  });
});

describe('l-tab-nav honours the system display settings', () => {
  it('moves the indicator without a transition under reduced motion (WCAG 2.3.3)', async () => {
    mount({ animated: true });
    expect(indicatorStyle().transitionDuration).toBe('0.15s');

    await emulateReducedMotion(true);

    expect(indicatorStyle().transitionDuration).toBe('0s');
    // The label only fades from one color to the other.
    expect(getComputedStyle(link('Profile')).transitionProperty).toBe('color');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps the underline in forced colors, painted in the selection color (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      mount({});

      expect(indicatorStyle().backgroundColor).toBe(systemColor('Highlight'));
    },
  );

  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps the pill in forced colors, with a readable label on it (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      mount({ variant: 'enclosed' });

      expect(indicatorStyle().backgroundColor).toBe(systemColor('Highlight'));
      expect(getComputedStyle(link('Profile')).color).toBe(systemColor('HighlightText'));
      // Without it, the browser paints a Canvas box over the pill, behind the text.
      expect(getComputedStyle(link('Profile')).getPropertyValue('forced-color-adjust')).toBe(
        'none',
      );
      expect(getComputedStyle(link('Security')).color).not.toBe(systemColor('HighlightText'));
    },
  );
});
