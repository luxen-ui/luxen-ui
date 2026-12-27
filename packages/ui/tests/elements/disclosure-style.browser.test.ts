import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors, emulatePrint, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// `.l-disclosure` is CSS only: everything it adds to a native `<details>` is a
// computed style, so this suite loads the tokens and the stylesheet. What the
// browser does on its own (toggling, the expanded state) is not tested.
import '../../src/css/tokens.css';
import '../../src/elements/disclosure/disclosure.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
  await emulatePrint(false);
});

type Marker = 'arrow' | 'plus' | 'none';

/** Without `marker`, the `<details>` carries no `data-marker` at all. */
function mount(marker?: Marker, open = false): void {
  host = document.createElement('div');
  const attribute = marker ? ` data-marker="${marker}"` : '';
  host.innerHTML = `
    <details class="l-disclosure"${attribute}${open ? ' open' : ''}>
      <summary>Shipping details</summary>
      <div>Ships in 2–3 business days.</div>
    </details>`;
  document.body.append(host);
}

const marker = () => getComputedStyle(host.querySelector('summary')!, '::after');

const panel = (details: HTMLElement) => getComputedStyle(details, '::details-content');

/** What a color, a system keyword or a token, resolves to right now. */
function systemColor(keyword: string): string {
  const probe = document.createElement('span');
  probe.style.color = keyword;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

describe('The marker is decoration', () => {
  it('is drawn by a mask on an empty pseudo-element, with no text to read (WCAG 1.1.1 / RGAA 1.2)', () => {
    mount('arrow');

    expect(marker().content).toBe('""');
    expect(marker().maskImage).not.toBe('none');
  });
});

describe('The marker defaults to the arrow', () => {
  it('draws the arrow when data-marker is absent', () => {
    mount('arrow');
    const arrow = marker().maskImage;
    host.remove();

    mount();

    expect(marker().maskImage).toBe(arrow);
    expect(marker().display).toBe('block');
  });

  it('turns the default arrow when open', () => {
    mount(undefined, true);

    expect(marker().rotate).toBe('180deg');
  });

  it('draws no marker with data-marker="none"', () => {
    mount('none');

    expect(marker().display).toBe('none');
  });
});

describe('.l-disclosure honours the system display settings', () => {
  it('turns the marker without a transition under reduced motion (WCAG 2.3.3)', async () => {
    mount('arrow');
    expect(marker().transitionDuration).toBe('0.2s');

    await emulateReducedMotion(true);

    expect(marker().transitionDuration).toBe('0s');
  });

  it('keeps reduced motion when a page sets the durations (WCAG 2.3.3)', async () => {
    mount('arrow', true);
    const details = host.querySelector('details')!;
    details.style.setProperty('--show-duration', '900ms');
    details.style.setProperty('--hide-duration', '900ms');
    expect(marker().transitionDuration).toBe('0.9s');

    await emulateReducedMotion(true);

    expect(marker().transitionDuration).toBe('0s');
    expect(panel(details).transitionDuration).toBe('0s');
    details.open = false;
    expect(marker().transitionDuration).toBe('0s');
    expect(panel(details).transitionDuration).toBe('0s');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none')).each([
    { name: 'default', kind: undefined },
    { name: 'arrow', kind: 'arrow' },
    { name: 'plus', kind: 'plus' },
  ] as const)(
    'paints the $name marker in the system text color in forced colors (WCAG 1.4.11 / RGAA 3.3)',
    async ({ kind }: { kind?: Marker }) => {
      await emulateForcedColors(true);
      mount(kind);

      expect(marker().color).toBe(systemColor('CanvasText'));
      expect(marker().backgroundImage).toContain('linear-gradient');
    },
  );
});

describe('A nested disclosure keeps its own marker', () => {
  function mountNested(outer: string): HTMLElement {
    host = document.createElement('div');
    host.innerHTML = `
      <details class="l-disclosure" ${outer} open>
        <summary>Billing</summary>
        <div>
          <details class="l-disclosure">
            <summary>Refunds</summary>
            <div>Within 30 days.</div>
          </details>
        </div>
      </details>`;
    document.body.append(host);
    return host.querySelector('details details summary')!;
  }

  const inner = (summary: HTMLElement) => getComputedStyle(summary, '::after');

  it('stays turned down while the outer disclosure is open', () => {
    expect(inner(mountNested('')).rotate).toBe('0deg');
  });

  it('keeps the arrow under an outer plus or none', () => {
    mount('arrow');
    const arrow = marker().maskImage;
    host.remove();

    expect(inner(mountNested('data-marker="plus"')).maskImage).toBe(arrow);
    host.remove();
    expect(inner(mountNested('data-marker="none"')).display).toBe('block');
  });

  it('gives no marker to a plain details inside the panel', () => {
    host = document.createElement('div');
    host.innerHTML = `
      <details class="l-disclosure" open>
        <summary>Billing</summary>
        <div><details><summary>Plain</summary>Text</details></div>
      </details>`;
    document.body.append(host);

    expect(
      getComputedStyle(host.querySelector('details details summary')!, '::after').content,
    ).toBe('none');
  });
});

/** Mounts any markup in a 320px-wide column. */
function mountHtml(html: string): HTMLDetailsElement {
  host = document.createElement('div');
  host.style.width = '320px';
  host.innerHTML = html;
  document.body.append(host);
  return host.querySelector('details')!;
}

const box = (selector: string) => host.querySelector(selector)!.getBoundingClientRect();

// Firefox has no interpolate-size: the panel opens at once there.
describe.skipIf(!CSS.supports('interpolate-size', 'allow-keywords'))(
  'The panel opens and closes with an animation',
  () => {
    /** Long enough for a measure to always fall inside the animation. */
    const SLOW = '--show-duration: 30s; --hide-duration: 30s';
    const PANEL = '<div><p style="height: 300px; margin: 0">Lamps ship in two days.</p></div>';
    const nextFrames = () => new Promise((resolve) => setTimeout(resolve, 100));

    it('grows from the summary after a click', async () => {
      const details = mountHtml(
        `<details class="l-disclosure" style="${SLOW}"><summary>Delivery</summary>${PANEL}</details>`,
      );

      await userEvent.click(host.querySelector('summary')!);
      await nextFrames();

      expect(details.open).toBe(true);
      expect(details.getBoundingClientRect().height).toBeLessThan(200);
      expect(panel(details).overflow).toBe('clip');
    });

    it('grows from the summary after a key press', async () => {
      const details = mountHtml(
        `<details class="l-disclosure" style="${SLOW}"><summary>Delivery</summary>${PANEL}</details>`,
      );

      await tabInto(host);
      // WebKit on macOS skips the summary with Tab.
      if (!host.querySelector('summary')!.matches(':focus')) return;
      await userEvent.keyboard('{Enter}');
      await nextFrames();

      expect(details.open).toBe(true);
      expect(details.getBoundingClientRect().height).toBeLessThan(200);
    });

    it('stops clipping its content once open, so a focus ring or a menu shows whole', async () => {
      const details = mountHtml(
        `<details class="l-disclosure" style="--show-duration: 20ms"><summary>Delivery</summary>${PANEL}</details>`,
      );

      await userEvent.click(host.querySelector('summary')!);

      await expect.poll(() => panel(details).overflow).toBe('visible');
      expect(details.getBoundingClientRect().height).toBeGreaterThan(300);
    });

    it('opens at once for a link to an id inside, so the page scrolls to the right place', async () => {
      const details = mountHtml(
        `<a href="#lamp-care">Care</a>
         <details class="l-disclosure" style="${SLOW}"><summary>Delivery</summary>
           <div><p style="height: 300px; margin: 0">Text</p><p id="lamp-care">Care</p></div>
         </details>`,
      );

      await userEvent.click(host.querySelector('a')!);
      await nextFrames();
      history.replaceState(null, '', location.pathname + location.search);

      expect(details.open).toBe(true);
      expect(details.getBoundingClientRect().height).toBeGreaterThan(300);
    });

    it('scrolls to an id inside while the pointer rests on the summary', async () => {
      const details = mountHtml(
        `<details class="l-disclosure" style="${SLOW}"><summary>Delivery</summary>
           <div><p style="height: 3000px; margin: 0">Text</p><p id="lamp-bulb">Bulb</p></div>
         </details>`,
      );
      await userEvent.hover(host.querySelector('summary')!);

      location.hash = 'lamp-bulb';
      await nextFrames();
      const { top } = box('#lamp-bulb');
      history.replaceState(null, '', location.pathname + location.search);
      scrollTo(0, 0);

      expect(details.open).toBe(true);
      expect(top).toBeLessThan(innerHeight);
    });
  },
);

describe('The summary lays out its label', () => {
  it('keeps an icon, a label and a badge together, and the marker at the end', () => {
    mountHtml(
      `<details class="l-disclosure"><summary><i>★</i><span>Orders</span><b>3</b></summary><div>Text</div></details>`,
    );

    expect(box('span').left - box('i').right).toBeCloseTo(8, 0);
    expect(box('b').left - box('span').right).toBeCloseTo(8, 0);
    expect(Number.parseFloat(marker().marginInlineStart)).toBeGreaterThan(50);
  });

  it('breaks a word longer than the row instead of pushing the marker out', () => {
    mountHtml(
      `<details class="l-disclosure"><summary>${'Lohnsteuer'.repeat(6)}</summary><div>Text</div></details>`,
    );
    const summary = host.querySelector('summary')!;

    expect(summary.scrollWidth).toBeLessThanOrEqual(summary.clientWidth);
  });

  it('breaks such a word inside a tag too, with the marker at the start', () => {
    mountHtml(
      `<details class="l-disclosure" data-marker-placement="start"><summary><span>${'Lohnsteuer'.repeat(6)}</span></summary><div>Text</div></details>`,
    );
    const summary = host.querySelector('summary')!;

    expect(summary.scrollWidth).toBeLessThanOrEqual(summary.clientWidth);
  });

  it('never breaks the word of a badge beside a long label', () => {
    mountHtml(
      `<details class="l-disclosure"><summary><span>What happens to my subscription when I change plan in the middle of a billing period</span><b>Recommended</b></summary><div>Text</div></details>`,
    );

    expect(box('b').height).toBeLessThan(30);
  });

  it('never breaks a word of its label when a flex row squeezes the disclosure', () => {
    mountHtml(
      `<div style="display: flex"><details class="l-disclosure"><summary>Subscription</summary><div>Text</div></details><div style="flex: 0 0 300px">Side</div></div>`,
    );

    expect(box('summary').height).toBe(44);
  });

  it('spaces the lines of a long label', () => {
    mount();
    const { fontSize, lineHeight } = getComputedStyle(host.querySelector('summary')!);

    expect(Number.parseFloat(lineHeight) / Number.parseFloat(fontSize)).toBeGreaterThanOrEqual(1.2);
  });

  it('gives a 44px tall target (WCAG 2.5.8)', () => {
    mount();

    expect(box('summary').height).toBe(44);
  });

  // The hover fill is only for a pointer that hovers.
  it.runIf(matchMedia('(hover: hover)').matches)(
    'tints the background it sits on when hovered',
    async () => {
      mount();

      await userEvent.hover(host.querySelector('summary')!);

      expect(getComputedStyle(host.querySelector('summary')!).backgroundColor).toBe(
        systemColor('var(--l-color-bg-state-hover)'),
      );
    },
  );

  it('rounds the focus ring like the bordered frame', () => {
    const details = mountHtml(
      `<details class="l-disclosure" data-variant="bordered"><summary>Delivery</summary><div>Text</div></details>`,
    );
    const summary = getComputedStyle(host.querySelector('summary')!);
    expect(summary.borderEndEndRadius).toBe('5px');

    details.open = true;

    expect(summary.borderStartStartRadius).toBe('5px');
    expect(summary.borderEndEndRadius).toBe('0px');
  });
});

describe('The panel pads what it holds', () => {
  const padding = (selector: string) => getComputedStyle(host.querySelector(selector)!);

  it('insets each of several paragraphs', () => {
    mountHtml(
      `<details class="l-disclosure" open><summary>Refunds</summary><p>In five days.</p><p id="last">To your card.</p></details>`,
    );

    expect(padding('p').paddingInlineStart).toBe('16px');
    expect(padding('p').paddingBlock).toBe('16px 0px');
    expect(padding('#last').paddingInlineStart).toBe('16px');
    expect(padding('#last').paddingBlock).toBe('0px 16px');
  });

  // Left outside, the margin is added at once at the end of the animation.
  it('keeps the margin of its content inside', () => {
    const details = mountHtml(
      `<details class="l-disclosure" open><summary>Refunds</summary><p style="margin: 16px 0">In five days.</p></details>`,
    );

    expect(details.getBoundingClientRect().bottom - box('p').bottom).toBeCloseTo(16, 0);
  });

  it('lines up the labels of nested disclosures', () => {
    mountHtml(
      `<details class="l-disclosure" open><summary>Notifications</summary>
        <details class="l-disclosure" id="a"><summary>Email</summary><div>Daily.</div></details>
        <details class="l-disclosure" id="b"><summary>Mobile</summary><div>Never.</div></details>
      </details>`,
    );

    expect(box('#b > summary').left).toBe(box('details > summary').left);
    expect(box('#a > summary').left).toBe(box('#b > summary').left);
  });
});

describe('The marker follows the page', () => {
  it('draws the glyph of --marker-icon, on this disclosure only', () => {
    const details = mountHtml(
      `<details class="l-disclosure"><summary>Delivery</summary><details class="l-disclosure" id="inner"><summary>Email</summary></details></details>`,
    );
    details.style.setProperty('--marker-icon', 'url("data:,own-marker")');

    expect(marker().maskImage).toContain('own-marker');
    expect(
      getComputedStyle(host.querySelector('#inner > summary')!, '::after').maskImage,
    ).not.toContain('own-marker');
  });

  it('grows with the text size of the browser (WCAG 1.4.4)', () => {
    mount();
    expect(marker().width).toBe('20px');

    document.documentElement.style.fontSize = '32px';
    const { width } = marker();
    document.documentElement.style.removeProperty('font-size');

    expect(width).toBe('40px');
  });

  it('paints the whole box, so a glyph drawn up to its edges is not cropped', () => {
    mount();

    expect(marker().backgroundSize).toBe('100% 100%');
  });

  it('is printed, without the line that a fill as wide as its mask leaves', async () => {
    mount();
    expect(marker().getPropertyValue('print-color-adjust')).toBe('exact');

    await emulatePrint(true);

    expect(marker().backgroundSize).toBe('calc(100% - 2px) calc(100% - 2px)');
  });

  it.each(['light', 'dark'] as const)(
    'reaches 3:1 on the background in %s mode (WCAG 1.4.11 / RGAA 3.3)',
    (scheme: 'light' | 'dark') => {
      mount();
      host.style.colorScheme = scheme;

      expect(
        contrast(marker().color, systemColor('var(--l-color-bg-surface)')),
      ).toBeGreaterThanOrEqual(3);
    },
  );
});

/** WCAG contrast ratio of two opaque CSS colors. */
function contrast(...colors: [string, string]): number {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const luminance = (color: string): number => {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
      const c = channel / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [x, y] = colors.map(luminance);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
