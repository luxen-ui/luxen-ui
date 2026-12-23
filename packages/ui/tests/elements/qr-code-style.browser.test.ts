import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

// Asserts what keeps an l-qr-code scannable on screen: dark modules on a light
// background whatever the theme or the system contrast settings, a size that
// follows --size without overflowing, and a logo centred in the square cleared
// for it. Component suites load no CSS, so the tokens are loaded here.
import '../../src/css/tokens.css';
import '../../src/html/elements/icon/index.js';
import { addIcon } from '../../src/html/elements/icon/index.js';
import type { Icon } from '../../src/html/elements/icon/icon.js';
import '../../src/html/elements/qr-code/index.js';
import type { QrCode } from '../../src/html/elements/qr-code/qr-code.js';
import { emulateForcedColors, emulateMoreContrast } from './support/media.js';

const BLACK = 'rgb(0, 0, 0)';
const WHITE = 'rgb(255, 255, 255)';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateMoreContrast(false);
  await emulateForcedColors(false);
});

async function mount(html: string, wrapperStyle = ''): Promise<QrCode> {
  host = document.createElement('div');
  host.style.cssText = wrapperStyle;
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-qr-code');
  const el = host.querySelector<QrCode>('l-qr-code')!;
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
  return el;
}

const fill = (el: QrCode, part: 'modules' | 'corners' | 'background') =>
  getComputedStyle(el.shadowRoot!.querySelector(`.${part}`)!).fill;

const CODE = `<l-qr-code value="https://example.com"></l-qr-code>`;
const TINTED = `<l-qr-code value="https://example.com" style="--color: rgb(30, 58, 138); --background-color: rgb(254, 249, 195)"></l-qr-code>`;
const TINTED_CORNERS = `<l-qr-code value="https://example.com" style="--color: rgb(30, 58, 138); --corner-color: rgb(22, 101, 52); --background-color: rgb(254, 249, 195)"></l-qr-code>`;
const CORNERED = `<l-qr-code value="https://example.com" style="--color: rgb(30, 58, 138); --corner-color: rgb(22, 101, 52)"></l-qr-code>`;

describe('An l-qr-code stays dark on light, the only polarity every scanner reads', () => {
  it('is black on white in a light theme', async () => {
    const el = await mount(CODE, 'color-scheme: light');

    expect(fill(el, 'modules')).toBe(BLACK);
    expect(fill(el, 'background')).toBe(WHITE);
  });

  it('does not invert in a dark theme', async () => {
    const el = await mount(CODE, 'color-scheme: dark; color: white; background: black');

    expect(fill(el, 'modules')).toBe(BLACK);
    expect(fill(el, 'background')).toBe(WHITE);
  });

  it('does not follow the text color around it', async () => {
    const el = await mount(CODE, 'color: rgb(255, 0, 0)');

    expect(fill(el, 'modules')).toBe(BLACK);
  });

  it('takes --color and --background-color', async () => {
    const el = await mount(TINTED);

    expect(fill(el, 'modules')).toBe('rgb(30, 58, 138)');
    expect(fill(el, 'background')).toBe('rgb(254, 249, 195)');
  });

  it('draws its corners in --color unless told otherwise', async () => {
    const el = await mount(TINTED);

    expect(fill(el, 'corners')).toBe('rgb(30, 58, 138)');
  });

  it('takes --corner-color for the corners only', async () => {
    const el = await mount(CORNERED);

    expect(fill(el, 'corners')).toBe('rgb(22, 101, 52)');
    expect(fill(el, 'modules')).toBe('rgb(30, 58, 138)');
  });

  it('takes the --l-qr-code-* tokens set on an ancestor', async () => {
    const el = await mount(CODE, '--l-qr-code-color: rgb(30, 58, 138)');

    expect(fill(el, 'modules')).toBe('rgb(30, 58, 138)');
  });
});

describe('An l-qr-code honours the system contrast settings', () => {
  // Asserted on a code mounted once the setting is on: Firefox does not restyle
  // a shadow root already in the page when the emulated setting changes. The
  // first code stays connected, which WebKit needs (see support/media.ts).
  it('goes back to black on white when more contrast is requested (WCAG 1.4.11)', async () => {
    const before = await mount(TINTED_CORNERS);
    expect(fill(before, 'modules')).not.toBe(BLACK);
    expect(fill(before, 'corners')).not.toBe(BLACK);
    const first = host;

    await emulateMoreContrast(true);
    const el = await mount(TINTED_CORNERS);
    first.remove();

    expect(fill(el, 'modules')).toBe(BLACK);
    expect(fill(el, 'corners')).toBe(BLACK);
    expect(fill(el, 'background')).toBe(WHITE);
  });

  // WebKit has no forced colors mode, so no `forced-color-adjust` either.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps its own colors in forced colors, which could invert the code',
    async () => {
      const before = await mount(CODE);
      expect(getComputedStyle(before.shadowRoot!.querySelector('svg')!).forcedColorAdjust).toBe(
        'none',
      );
      const first = host;

      await emulateForcedColors(true);
      const el = await mount(CODE);
      first.remove();

      expect(fill(el, 'modules')).toBe(BLACK);
      expect(fill(el, 'background')).toBe(WHITE);
    },
  );

  // An icon logo draws in `currentColor`: forced to the system text color, it
  // could turn white on the white square cleared for it.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps an icon logo in --color in forced colors',
    async () => {
      const LOGO_CODE = `<l-qr-code value="https://example.com" style="--color: rgb(0, 80, 0)"><l-icon name="lucide:wifi"></l-icon></l-qr-code>`;
      await mount(LOGO_CODE);
      const first = host;

      await emulateForcedColors(true);
      const el = await mount(LOGO_CODE);
      first.remove();

      expect(getComputedStyle(el.querySelector('l-icon')!).color).toBe('rgb(0, 80, 0)');
    },
  );
});

describe('An l-qr-code is sized in CSS', () => {
  const box = (el: Element) => {
    const { width, height } = el.getBoundingClientRect();
    return { width, height };
  };

  it('is a 10rem square by default', async () => {
    const el = await mount(CODE);

    expect(box(el)).toEqual({ width: 160, height: 160 });
  });

  it('follows --size', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com" style="--size: 240px"></l-qr-code>`,
    );

    expect(box(el)).toEqual({ width: 240, height: 240 });
  });

  it('never grows wider than its container, and stays square', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com" style="--size: 100rem"></l-qr-code>`,
      'width: 120px',
    );

    expect(box(el)).toEqual({ width: 120, height: 120 });
  });

  it('holds its square before a value is set, so nothing shifts when the code appears', async () => {
    const el = await mount(`<l-qr-code></l-qr-code>`);

    expect(box(el)).toEqual({ width: 160, height: 160 });
  });

  it('keeps its size beside text in a flex row, where the text wraps instead', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com"></l-qr-code>
       <p>Scan to continue on your phone, or open example.com/app in your browser.</p>`,
      'display: flex; width: 240px',
    );
    // The drawing, not the box: Firefox stretches the box to the height of the
    // row, past its aspect ratio, and the drawing stays a centered square.
    const drawing = el.shadowRoot!.querySelector('.background')!.getBoundingClientRect();

    expect(drawing.width).toBeCloseTo(160, 1);
    expect(drawing.height).toBeCloseTo(160, 1);
  });

  it('lets its container center it', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com"></l-qr-code><a href="https://example.com">example.com</a>`,
      'display: flex; flex-direction: column; align-items: center; width: 300px',
    );

    expect(el.getBoundingClientRect().left - host.getBoundingClientRect().left).toBe(70);
  });

  it('makes a container sized by its content as wide as the code', async () => {
    const el = await mount(
      `<div style="display: flex; flex-direction: column; align-items: center"><l-qr-code value="https://example.com"></l-qr-code></div>`,
      'display: flex',
    );

    expect(el.parentElement!.getBoundingClientRect().width).toBe(160);
  });

  it('fills its square with the drawing', async () => {
    const el = await mount(CODE);

    expect(box(el.shadowRoot!.querySelector('svg')!)).toEqual(box(el));
  });
});

describe('An l-qr-code never draws modules too small to scan', () => {
  // 0.396mm per module, the minimum of the GS1 General Specifications
  // (table 5-46), in CSS pixels.
  const MODULE_FLOOR = (0.396 * 96) / 25.4;
  const DENSE = 'https://example.com/'.padEnd(500, 'abcdefghij');
  const LOGO = `<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />`;

  const widthOf = (el: Element) => el.getBoundingClientRect().width;
  const modulesOf = (el: QrCode) => el.shadowRoot!.querySelector('svg')!.viewBox.baseVal.width;

  it('ignores a --size too small for a short value', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com" style="--size: 1rem"></l-qr-code>`,
    );

    expect(widthOf(el)).toBeGreaterThan(16);
    expect(widthOf(el)).toBeCloseTo(modulesOf(el) * MODULE_FLOOR, 1);
  });

  it('keeps its minimum when the page rewrites its style attribute', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com" style="--size: 2rem"></l-qr-code>`,
    );

    el.setAttribute('style', '--size: 1rem');

    expect(widthOf(el)).toBeCloseTo(modulesOf(el) * MODULE_FLOOR, 1);
  });

  it('overflows a container too narrow for a dense code, rather than shrink', async () => {
    const el = await mount(`<l-qr-code></l-qr-code>`, 'width: 100px');
    el.value = DENSE;
    await el.updateComplete;

    expect(widthOf(el)).toBeGreaterThan(100);
    expect(widthOf(el)).toBeCloseTo(modulesOf(el) * MODULE_FLOOR, 1);
    expect(el.getBoundingClientRect().height).toBeCloseTo(widthOf(el), 1);
  });

  it('asks more room for a denser code', async () => {
    const short = await mount(
      `<l-qr-code value="https://example.com" style="--size: 1rem"></l-qr-code>`,
    );
    const shortWidth = widthOf(short);
    host.remove();
    const dense = await mount(`<l-qr-code style="--size: 1rem"></l-qr-code>`);
    dense.value = DENSE;
    await dense.updateComplete;

    expect(widthOf(dense)).toBeGreaterThan(shortWidth);
  });

  it('asks more room once a logo is slotted, since the code gets denser', async () => {
    const plain = await mount(
      `<l-qr-code value="https://example.com/pricing" style="--size: 1rem"></l-qr-code>`,
    );
    const plainWidth = widthOf(plain);
    host.remove();
    const withLogo = await mount(
      `<l-qr-code value="https://example.com/pricing" style="--size: 1rem">${LOGO}</l-qr-code>`,
    );

    expect(widthOf(withLogo)).toBeGreaterThan(plainWidth);
  });

  it('leaves a code that is large enough at its --size', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com" style="--size: 6rem"></l-qr-code>`,
    );

    expect(widthOf(el)).toBe(96);
  });

  it('holds no minimum once the value is emptied', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com" style="--size: 1rem"></l-qr-code>`,
    );

    el.value = '';
    await el.updateComplete;

    expect(widthOf(el)).toBe(16);
  });
});

describe('A slotted logo sits in the square cleared for it', () => {
  const LOGO = `<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />`;

  async function mountWithLogo(logoSize: string) {
    const el = await mount(
      `<l-qr-code value="https://example.com/pricing?plan=team" logo-size="${logoSize}" style="--size: 400px">${LOGO}</l-qr-code>`,
    );
    return {
      code: el.getBoundingClientRect(),
      logo: el.querySelector('img')!.getBoundingClientRect(),
      // Width of the symbol, the code without its quiet zone, in CSS pixels.
      symbol: 400 - (8 * 400) / el.shadowRoot!.querySelector('svg')!.viewBox.baseVal.width,
    };
  }

  for (const logoSize of ['0.1', '0.2', '0.25']) {
    it(`is centred at logo-size ${logoSize}`, async () => {
      const { code, logo } = await mountWithLogo(logoSize);

      expect(logo.left + logo.width / 2).toBeCloseTo(code.left + code.width / 2, 1);
      expect(logo.top + logo.height / 2).toBeCloseTo(code.top + code.height / 2, 1);
      expect(logo.width).toBeCloseTo(logo.height, 1);
    });
  }

  for (const logoSize of ['0.1', '0.2']) {
    it(`is ${logoSize} of the code wide at logo-size ${logoSize}`, async () => {
      const { logo, symbol } = await mountWithLogo(logoSize);

      expect(logo.width / symbol).toBeCloseTo(Number(logoSize), 2);
    });
  }

  it('grows with logo-size', async () => {
    const small = await mountWithLogo('0.1');
    host.remove();
    const large = await mountWithLogo('0.25');

    expect(large.logo.width).toBeGreaterThan(small.logo.width);
  });

  it('is never wider than a quarter of the code', async () => {
    const { logo, symbol } = await mountWithLogo('0.9');

    expect(logo.width / symbol).toBeLessThanOrEqual(0.25 + 1e-3);
  });
});

describe('A slotted icon fills the logo box', () => {
  addIcon('qr-logo:square', {
    body: '<rect width="24" height="24" fill="currentColor"/>',
    width: 24,
    height: 24,
  });

  async function glyphOf(logoSize: string) {
    const el = await mount(
      `<l-qr-code value="https://example.com/pricing?plan=team" logo-size="${logoSize}" style="--size: 400px"><l-icon name="qr-logo:square"></l-icon></l-qr-code>`,
    );
    const icon = el.querySelector<Icon>('l-icon')!;
    await icon.updateComplete;
    const inner = icon.renderRoot.querySelector('iconify-icon')!;
    await vi.waitFor(() => {
      if (!inner.shadowRoot?.querySelector('svg')) throw new Error('no <svg> painted yet');
    });
    return {
      code: el.getBoundingClientRect(),
      box: icon.getBoundingClientRect(),
      glyph: inner.shadowRoot!.querySelector('svg')!.getBoundingClientRect(),
    };
  }

  it('centres the glyph on the code, not just its box', async () => {
    const { code, glyph } = await glyphOf('0.2');

    expect(glyph.left + glyph.width / 2).toBeCloseTo(code.left + code.width / 2, 1);
    expect(glyph.top + glyph.height / 2).toBeCloseTo(code.top + code.height / 2, 1);
  });

  for (const logoSize of ['0.1', '0.25']) {
    it(`draws the glyph as wide as the logo box at logo-size ${logoSize}`, async () => {
      const { box, glyph } = await glyphOf(logoSize);

      expect(glyph.width).toBeCloseTo(box.width, 1);
    });
  }
});
