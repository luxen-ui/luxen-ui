import { afterEach, describe, expect, it } from 'vite-plus/test';

// Component suites load no CSS, so this one pulls in the tokens: the carousel's
// default colors read them, and without them every color would resolve to
// nothing. It guards the dark mode the hard-coded defaults once ignored (a
// near-black current dot on a near-black page).
import '../../src/css/tokens.css';
import '../../src/html/elements/carousel/index.js';
import '../../src/html/elements/carousel-item/index.js';
import type { Carousel } from '../../src/html/elements/carousel/carousel.js';

/** WCAG 1.4.11: a control's marks keep 3:1 against the colors around them. */
const MIN_CONTRAST = 3;

let host: HTMLElement | undefined;

afterEach(() => host?.remove());

const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

type Rgb = [number, number, number];

/**
 * Paint `color` over `under` and read back the opaque sRGB pixel. A canvas
 * keeps its previous `fillStyle` when handed a string it cannot parse, so
 * seeding it twice turns an unresolved token into a throw, not a black pixel.
 */
function paint(color: string, under = '#fff'): Rgb {
  const seededWith = (seed: string) => {
    ctx.fillStyle = seed;
    ctx.fillStyle = color;
    return ctx.fillStyle;
  };
  if (seededWith('#000') !== seededWith('#fff')) {
    throw new Error(
      `Not a color: ${JSON.stringify(color)}. Rebuild the tokens with \`vp run @luxen-ui/design-tokens#build\`.`,
    );
  }
  ctx.fillStyle = under;
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

const hex = ([r, g, b]: Rgb) => `rgb(${r} ${g} ${b})`;

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const SCHEMES = ['light', 'dark'] as const;
type Scheme = (typeof SCHEMES)[number];

/** A carousel with dots, on the page surface, in one color scheme. */
async function mount(scheme: Scheme) {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.style.backgroundColor = 'var(--l-color-surface)';
  host.innerHTML = `
    <l-carousel with-dots loop style="width: 300px">
      <l-carousel-item aria-label="1 of 3" style="height: 120px">One</l-carousel-item>
      <l-carousel-item aria-label="2 of 3" style="height: 120px">Two</l-carousel-item>
      <l-carousel-item aria-label="3 of 3" style="height: 120px">Three</l-carousel-item>
    </l-carousel>`;
  document.body.append(host);
  await customElements.whenDefined('l-carousel');
  const el = host.querySelector<Carousel>('l-carousel')!;
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 50));
  await el.updateComplete;
  const root = el.shadowRoot!;
  const page = paint(getComputedStyle(host).backgroundColor);
  return { root, page };
}

const markColor = (root: ShadowRoot, selector: string) =>
  getComputedStyle(root.querySelector(`${selector} i`)!).backgroundColor;

describe('l-carousel default colors follow the color scheme', () => {
  it.each(SCHEMES)(
    'shows the current dot at 3:1 on the page in %s mode',
    async (scheme: Scheme) => {
      const { root, page } = await mount(scheme);
      const dot = paint(markColor(root, '.dot--selected'), hex(page));

      expect(contrast(dot, page)).toBeGreaterThanOrEqual(MIN_CONTRAST);
    },
  );

  it.each(SCHEMES)('shows the other dots at 3:1 on the page in %s mode', async (scheme: Scheme) => {
    const { root, page } = await mount(scheme);
    const dot = paint(markColor(root, '.dot:not(.dot--selected)'), hex(page));

    expect(contrast(dot, page)).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it.each(SCHEMES)('shows the arrow at 3:1 on its button in %s mode', async (scheme: Scheme) => {
    const { root, page } = await mount(scheme);
    const button = root.querySelector<HTMLElement>('.button-next')!;
    const fill = paint(getComputedStyle(button).backgroundColor, hex(page));
    const arrow = paint(
      getComputedStyle(button.querySelector('.arrow')!).backgroundColor,
      hex(fill),
    );

    expect(contrast(arrow, fill)).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it('paints the buttons with the page surface in dark mode, not a white fill', async () => {
    const { root, page } = await mount('dark');
    const fill = paint(
      getComputedStyle(root.querySelector<HTMLElement>('.button-next')!).backgroundColor,
      hex(page),
    );

    expect(contrast(fill, page)).toBeLessThan(1.5);
  });
});
