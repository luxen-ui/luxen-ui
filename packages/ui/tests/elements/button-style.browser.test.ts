// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// `.l-button` is CSS only. This suite measures what the stylesheet promises on
// the docs page: sizes, contrast and the edge kept for forced colors. Component
// suites load no CSS, so the tokens and the skin are imported here.
import '../../src/css/tokens.css';
import '../../src/css/elements/button.css';
import '../../src/css/elements/input.css';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';
import '../../src/html/elements/alert-dialog/index.js';
import type { AlertDialog } from '../../src/html/elements/alert-dialog/alert-dialog.js';

// --- color plumbing: composite down to the page surface, then measure -------
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
type Rgba = [number, number, number, number];

/** Any CSS color (oklch, color-mix, light-dark…) as sRGB + alpha. */
function parse(color: string): Rgba {
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

const over = (fg: Rgba, bg: Rgba): Rgba => [
  fg[0] * fg[3] + bg[0] * (1 - fg[3]),
  fg[1] * fg[3] + bg[1] * (1 - fg[3]),
  fg[2] * fg[3] + bg[2] * (1 - fg[3]),
  1,
];

function luminance([r, g, b]: Rgba): number {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

function contrast(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const SCHEMES = ['light', 'dark'] as const;
type Scheme = (typeof SCHEMES)[number];

let host: HTMLElement;

afterEach(() => host?.remove());

/** Mounts in a pane of the given scheme, so `light-dark()` resolves per pane. */
function mount(html: string, scheme: Scheme = 'light'): HTMLElement {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

/** A token as a color, resolved in the mounted pane. */
function token(name: string): Rgba {
  const probe = document.createElement('i');
  probe.style.color = `var(${name})`;
  host.append(probe);
  const color = parse(getComputedStyle(probe).color);
  probe.remove();
  return color;
}

/** Text against its own fill, both composited over the page surface. */
function textContrast(el: Element): number {
  const cs = getComputedStyle(el);
  const fill = over(parse(cs.backgroundColor), token('--l-color-surface'));
  return contrast(over(parse(cs.color), fill), fill);
}
const VARIANTS = ['', 'primary', 'destructive'];

/** Stops the color fade, so a measure is the end color and not one of its frames. */
function stopFade(el: HTMLElement): void {
  el.style.transition = 'none';
}

/** Every style rule on `.l-button`, with the media queries around it. */
function styleRules(): { rule: CSSStyleRule; media: string }[] {
  const found: { rule: CSSStyleRule; media: string }[] = [];
  const walk = (rules: CSSRuleList, media: string, parent: string) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        const selector = rule.selectorText.replace(/&/g, parent);
        if (rule.style.length && selector.includes('.l-button')) found.push({ rule, media });
        walk(rule.cssRules, media, selector);
      } else if ('cssRules' in rule) {
        const query = rule instanceof CSSMediaRule ? ` ${rule.conditionText}` : '';
        walk((rule as CSSGroupingRule).cssRules, media + query, parent);
      }
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules, '', '');
  return found;
}

describe('A button keeps a comfortable target (WCAG 2.5.8)', () => {
  it.each([
    ['sm', 32],
    ['', 36],
    ['lg', 40],
    ['xl', 44],
  ])('is %s → %ipx tall, and as wide when it holds only an icon', (size: string, px: number) => {
    mount(
      `<button class="l-button" data-icon-only data-size="${size}" aria-label="Add">+</button>`,
    );
    const box = host.querySelector('button')!.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([px, px]);
  });
});

describe('A button stays readable (WCAG 1.4.3 / RGAA 3.2)', () => {
  for (const scheme of SCHEMES) {
    it.each(VARIANTS)(
      `keeps its label at 4.5:1 on its fill — "%s", ${scheme}`,
      (variant: string) => {
        mount(`<button class="l-button" data-variant="${variant}">Save</button>`, scheme);
        expect(textContrast(host.querySelector('button')!)).toBeGreaterThanOrEqual(4.5);
      },
    );

    it.each(
      VARIANTS.flatMap((variant) => [
        [variant, ''],
        [variant, 'aria-pressed="true"'],
      ]),
    )(
      `keeps it while hovered, clicked and pressed — "%s" %s, ${scheme}`,
      async (variant: string, pressed: string) => {
        mount(
          `<button class="l-button" data-variant="${variant}" ${pressed}>Save</button>`,
          scheme,
        );
        const button = host.querySelector('button')!;
        stopFade(button);
        expect(textContrast(button)).toBeGreaterThanOrEqual(4.5);
        await userEvent.hover(button);
        expect(button.matches(':hover')).toBe(true);
        expect(textContrast(button)).toBeGreaterThanOrEqual(4.5);
        // The fill of a click, read without holding the mouse down.
        button.style.backgroundColor = 'var(--background-color-active)';
        expect(textContrast(button)).toBeGreaterThanOrEqual(4.5);
      },
    );

    it(`draws a focus ring at 3:1 against the page — ${scheme} (WCAG 1.4.11 / RGAA 3.3)`, () => {
      mount('', scheme);
      expect(
        contrast(token('--l-focus-ring-color'), token('--l-color-surface')),
      ).toBeGreaterThanOrEqual(3);
    });
  }
});

// A button sits beside a field in a toolbar, an input group or a form's
// actions: the two share one edge, so the button reads the field's border.
describe('A button shares the edge of the field beside it', () => {
  const borderOf = (el: Element) => parse(getComputedStyle(el).borderTopColor);

  it.each(SCHEMES)('has the text-field border at rest — %s', (scheme: Scheme) => {
    mount(
      '<input class="l-input" aria-label="Search"><button class="l-button">Show</button>',
      scheme,
    );
    expect(borderOf(host.querySelector('button')!)).toEqual(borderOf(host.querySelector('input')!));
  });

  it('has the text-field border on hover', async () => {
    mount('<input class="l-input" aria-label="Search"><button class="l-button">Show</button>');
    const [input, button] = [host.querySelector('input')!, host.querySelector('button')!];
    // Transitions off: the measure is the end color, not a frame of the fade.
    for (const el of [input, button]) el.style.transition = 'none';
    await userEvent.hover(input);
    const field = borderOf(input);
    await userEvent.hover(button);
    expect(borderOf(button)).toEqual(field);
  });
});

describe('A button tells its states apart', () => {
  it.each(SCHEMES)(
    'is lighter under the pointer than once pressed — %s',
    async (scheme: Scheme) => {
      mount(
        `<button class="l-button">Bold</button>
       <button class="l-button" aria-pressed="true">Italic</button>`,
        scheme,
      );
      const [button, pressed] = host.querySelectorAll('button');
      for (const el of [button, pressed]) stopFade(el);
      const fill = (el: Element) => parse(getComputedStyle(el).backgroundColor);
      const rest = fill(button);
      await userEvent.hover(button);
      expect(button.matches(':hover')).toBe(true);
      expect(contrast(fill(button), rest)).toBeGreaterThan(1.05);
      expect(contrast(fill(pressed), fill(button))).toBeGreaterThan(1.05);
    },
  );
});

describe('Buttons in a line of text share one center', () => {
  it('lines up text and icon-only buttons, at every size', () => {
    mount(`<p>
      <button class="l-button">Export</button>
      <button class="l-button" data-icon-only aria-label="Add">
        <svg width="1em" height="1em" viewBox="0 0 1 1"></svg>
      </button>
      <button class="l-button" data-size="sm">Filter</button>
    </p>`);
    const [first, ...others] = [...host.querySelectorAll('button')].map((el) => {
      const box = el.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    // Browsers snap boxes to the pixel.
    for (const center of others) expect(Math.abs(center - first)).toBeLessThanOrEqual(0.5);
  });
});

describe('A button that cannot be used looks it', () => {
  it.each(['disabled', 'aria-disabled="true"'])('dims a button with %s', (attribute: string) => {
    mount(`<button class="l-button" ${attribute}>Save</button>`);
    const style = getComputedStyle(host.querySelector('button')!);
    expect(style.opacity).toBe('0.4');
    expect(style.cursor).toBe('not-allowed');
  });
});

describe('A busy button keeps a clear focus ring (WCAG 1.4.11 / RGAA 3.3)', () => {
  it.each(SCHEMES)('dims its label and fill, not its ring — %s', async (scheme: Scheme) => {
    mount('<button class="l-button" aria-disabled="true">Saving…</button>', scheme);
    await tabInto(host);
    const button = host.querySelector('button')!;
    expect(button.matches(':focus-visible')).toBe(true);

    const style = getComputedStyle(button);
    const [r, g, b, a] = parse(style.outlineColor);
    const surface = token('--l-color-surface');
    const ring = over([r, g, b, a * parseFloat(style.opacity)], surface);
    expect(contrast(ring, surface)).toBeGreaterThanOrEqual(3);
    // Still greyed: well under the contrast of a usable label.
    expect(textContrast(button)).toBeLessThan(4);
  });
});

describe('A button looks the same without a CSS reset', () => {
  it('takes the font of the page, in the alert dialog too', async () => {
    mount(`
      <div style="font-family: Georgia">
        <button class="l-button">Save</button>
        <l-alert-dialog title="Delete?">Body</l-alert-dialog>
      </div>
    `);
    const dialog = host.querySelector<AlertDialog>('l-alert-dialog')!;
    await dialog.updateComplete;
    const buttons = [
      host.querySelector('button')!,
      ...dialog.shadowRoot!.querySelectorAll('button'),
    ];
    expect(buttons.length).toBe(3);
    for (const button of buttons) expect(getComputedStyle(button).fontFamily).toBe('Georgia');
  });

  it('gives a link the box of a button', () => {
    mount(`
      <a class="l-button" href="#orders">Orders</a>
      <a class="l-button" data-icon-only href="#orders" aria-label="Orders">+</a>
    `);
    const [text, icon] = [...host.querySelectorAll('a')].map((a) => a.getBoundingClientRect());
    expect(text.height).toBe(36);
    expect([icon.width, icon.height]).toEqual([36, 36]);
  });

  it('goes away with the hidden attribute', () => {
    mount('<button class="l-button" hidden>Save</button>');
    expect(getComputedStyle(host.querySelector('button')!).display).toBe('none');
  });
});

describe('An icon-only button keeps its icon at 20px', () => {
  it.each(['12px', '40px'])('whatever the text around it — %s', (size: string) => {
    mount(`
      <div style="font-size: ${size}">
        <button class="l-button" data-icon-only data-size="sm" aria-label="Add">
          <svg width="1em" height="1em" viewBox="0 0 1 1"></svg>
        </button>
      </div>
    `);
    const icon = host.querySelector('svg')!.getBoundingClientRect();
    expect([icon.width, icon.height]).toEqual([20, 20]);
  });
});

describe('The press effect answers a usable button only', () => {
  afterEach(() => emulateReducedMotion(false));

  /** The shift and the scale of a button while the pointer is held down on it. */
  async function shiftWhilePressed(button: HTMLElement): Promise<string> {
    let shift = '';
    button.addEventListener(
      'pointerdown',
      () => {
        const style = getComputedStyle(button);
        shift = `${style.translate} / ${style.scale}`;
      },
      { once: true },
    );
    // `force`: Playwright refuses to click an `aria-disabled` button.
    await userEvent.click(button, { force: true });
    return shift;
  }

  it('moves a usable button, not an aria-disabled one', async () => {
    mount(`
      <button class="l-button" data-press-effect>Save</button>
      <button class="l-button" data-press-effect aria-disabled="true">Saving…</button>
    `);
    const [usable, busy] = host.querySelectorAll('button');
    expect(await shiftWhilePressed(usable)).toBe('0px 1px / 0.98');
    expect(await shiftWhilePressed(busy)).toBe('none / none');
  });

  it('keeps the button in place under reduced motion (WCAG 2.3.3)', async () => {
    mount(`<button class="l-button" data-press-effect>Save</button>`);
    await emulateReducedMotion(true);
    expect(await shiftWhilePressed(host.querySelector('button')!)).toBe('none / none');
  });
});

describe('A tap leaves no hover behind', () => {
  // No test browser here reports a screen that cannot hover, so the media query
  // around the rule is read from the stylesheet.
  it('reacts to hover only where the pointer can hover', () => {
    const hoverRules = styleRules().filter(
      ({ rule }) =>
        rule.selectorText.includes(':hover') && rule.style.backgroundColor.includes('-hover'),
    );
    expect(hoverRules.length).toBeGreaterThan(0);
    for (const { media } of hoverRules) expect(media).toContain('(hover: hover)');
  });
});

describe('A pressed button stands out in forced colors (WCAG 1.4.11)', () => {
  afterEach(() => emulateForcedColors(false));

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'is painted in the selection colors, hovered or not',
    async () => {
      mount(`
        <button class="l-button" aria-pressed="true">Bold</button>
        <label class="l-button"><input type="checkbox" checked />Italic</label>
        <button class="l-button" aria-pressed="false">Underline</button>
      `);
      const [bold, italic, underline] = host.querySelectorAll<HTMLElement>('.l-button');
      for (const el of [bold, italic, underline]) stopFade(el);
      await emulateForcedColors(true);

      const probe = document.createElement('i');
      probe.style.cssText =
        'forced-color-adjust: none; background-color: Highlight; color: HighlightText';
      host.append(probe);
      const pair = (el: Element) => {
        const style = getComputedStyle(el);
        return [style.backgroundColor, style.color];
      };
      await expect.poll(() => pair(bold)).toEqual(pair(probe));
      expect(pair(italic)).toEqual(pair(probe));
      expect(pair(underline)).not.toEqual(pair(probe));
      // Without it, the browser paints a Canvas box behind the label.
      expect(getComputedStyle(bold).forcedColorAdjust).toBe('none');

      await userEvent.hover(bold);
      expect(pair(bold)).toEqual(pair(probe));
    },
  );
});

describe('A button keeps its edge in forced colors (WCAG 1.4.11)', () => {
  afterEach(() => emulateForcedColors(false));

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none')).each(VARIANTS)(
    'keeps a border for the system to paint — "%s"',
    async (variant: string) => {
      mount(`<button class="l-button" data-variant="${variant}">Save</button>`);
      const button = host.querySelector('button')!;
      expect(getComputedStyle(button).borderTopStyle).toBe('solid');
      expect(parseFloat(getComputedStyle(button).borderTopWidth)).toBeGreaterThanOrEqual(1);

      await emulateForcedColors(true);
      // Polled: the emulation reaches the page a moment after the command returns.
      // Not transparent is what matters: the system color may keep the alpha
      // of the authored one (0.8 in the Chromium of the CI).
      await expect
        .poll(() => parse(getComputedStyle(button).borderTopColor)[3])
        .toBeGreaterThan(0.5);
    },
  );
});

describe('A button that opens a menu shows a caret', () => {
  const caret = (button: Element) => getComputedStyle(button, '::after');

  it('draws the system chevron after the label, and only with data-with-caret', () => {
    mount(`
      <button class="l-button" data-with-caret>Options</button>
      <button class="l-button">Save</button>
    `);
    const [withCaret, without] = host.querySelectorAll('button');
    expect(caret(withCaret).maskImage).toContain('data:image/svg+xml');
    expect(caret(withCaret).width).toBe(caret(withCaret).height);
    expect(parseFloat(caret(withCaret).width)).toBeGreaterThan(0);
    expect(caret(without).content).toBe('none');
  });

  for (const scheme of SCHEMES) {
    it.each(VARIANTS)(
      `mutes the label color for it, and keeps it at 4.5:1 on the fill — "%s", ${scheme} (WCAG 1.4.11)`,
      (variant: string) => {
        mount(
          `<button class="l-button" data-with-caret data-variant="${variant}">Options</button>`,
          scheme,
        );
        const button = host.querySelector('button')!;
        const label = parse(getComputedStyle(button).color);
        const glyph = parse(caret(button).backgroundColor);
        // The label's own hue, made lighter on the fill by its alpha.
        for (const channel of [0, 1, 2]) expect(glyph[channel]).toBeCloseTo(label[channel], -1);
        expect(glyph[3]).toBeLessThan(label[3]);

        const fill = over(
          parse(getComputedStyle(button).backgroundColor),
          token('--l-color-surface'),
        );
        // WCAG 1.4.11 asks 3:1 of a graphic. The chevron keeps the 4.5:1 of
        // text: muted, it still reads as firmly as its label's own words do.
        expect(contrast(over(glyph, fill), fill)).toBeGreaterThanOrEqual(4.5);
      },
    );
  }

  it('paints it in --caret-color, set on the button or on an ancestor', () => {
    mount(`
      <button class="l-button" data-with-caret style="--caret-color: rgb(255, 0, 0)">Options</button>
      <div style="--caret-color: rgb(0, 0, 255)">
        <button class="l-button" data-with-caret>Options</button>
      </div>
    `);
    const [own, inherited] = host.querySelectorAll('button');
    expect(caret(own).backgroundColor).toBe('rgb(255, 0, 0)');
    expect(caret(inherited).backgroundColor).toBe('rgb(0, 0, 255)');
    // The label keeps its own color.
    expect(getComputedStyle(own).color).not.toBe('rgb(255, 0, 0)');
  });

  it('hides it while the button is busy, and keeps the button width', () => {
    mount(`
      <button class="l-button" data-with-caret>Options</button>
      <button class="l-button" data-with-caret aria-busy="true">Options</button>
    `);
    const [idle, busy] = host.querySelectorAll('button');
    expect(caret(idle).visibility).toBe('visible');
    expect(caret(busy).visibility).toBe('hidden');
    expect(busy.getBoundingClientRect().width).toBe(idle.getBoundingClientRect().width);
  });

  it('widens an icon-only button to hold its icon and the caret', () => {
    mount(`
      <button class="l-button" data-icon-only data-with-caret aria-label="Settings">
        <span style="inline-size: 1em; block-size: 1em"></span>
      </button>
      <button class="l-button" data-icon-only data-with-caret aria-label="More options"></button>
    `);
    const [iconAndCaret, caretOnly] = host.querySelectorAll('button');
    const box = (el: Element) => el.getBoundingClientRect();
    // The icon, the gap and the caret all fit inside the padding.
    const icon = box(iconAndCaret.querySelector('span')!);
    const style = getComputedStyle(iconAndCaret);
    expect(box(iconAndCaret).width).toBeGreaterThanOrEqual(
      icon.width +
        parseFloat(style.columnGap) +
        parseFloat(caret(iconAndCaret).width) +
        2 * parseFloat(style.paddingInlineStart),
    );
    // A button holding the caret alone (the split button) stays square.
    expect(box(caretOnly).width).toBe(box(caretOnly).height);
  });

  it('turns it while the l-dropdown it opens is open', async () => {
    mount(`
      <l-dropdown>
        <button slot="trigger" class="l-button" data-with-caret>Options</button>
        <l-dropdown-item>Edit</l-dropdown-item>
      </l-dropdown>
    `);
    const button = host.querySelector('button')!;
    await customElements.whenDefined('l-dropdown');
    expect(caret(button).rotate).toBe('none');

    await userEvent.click(button);
    await expect.poll(() => caret(button).rotate).toBe('180deg');
  });

  describe('with reduced motion', () => {
    afterEach(() => emulateReducedMotion(false));

    it('turns it without animation', async () => {
      mount('<button class="l-button" data-with-caret>Options</button>');
      const button = host.querySelector('button')!;
      expect(parseFloat(caret(button).transitionDuration)).toBeGreaterThan(0);

      await emulateReducedMotion(true);
      await expect.poll(() => caret(button).transitionDuration).toBe('0s');
    });
  });

  describe('in forced colors (WCAG 1.4.11)', () => {
    afterEach(() => emulateForcedColors(false));

    // WebKit has no forced colors mode. A disabled trigger is painted in the
    // system's disabled color, and its caret has to follow the label there too.
    it.skipIf(!CSS.supports('forced-color-adjust', 'none')).each(['', 'disabled'])(
      'keeps it visible, in the system color of the label — "%s"',
      async (state: string) => {
        mount(`<button class="l-button" data-with-caret ${state}>Options</button>`);
        const button = host.querySelector('button')!;

        await emulateForcedColors(true);
        await expect.poll(() => caret(button).backgroundColor).toBe(getComputedStyle(button).color);
        expect(parse(caret(button).backgroundColor)[3]).toBe(1);
      },
    );

    // A brand color would bypass the user's palette: the system color wins.
    it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
      'ignores --caret-color for the system color of the label',
      async () => {
        mount(
          '<button class="l-button" data-with-caret style="--caret-color: rgb(255, 0, 0)">Options</button>',
        );
        const button = host.querySelector('button')!;

        await emulateForcedColors(true);
        await expect.poll(() => caret(button).backgroundColor).toBe(getComputedStyle(button).color);
      },
    );
  });
});
