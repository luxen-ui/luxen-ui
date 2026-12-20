import { afterEach, describe, expect, it } from 'vite-plus/test';

// Component suites load no CSS, so this one pulls in the tokens and the skins it
// measures. axe's `color-contrast` rule does check text, but only on what a
// fixture renders: an empty-state message or a dropdown group label in a
// closed overlay never reaches it, and neither does the overlay surface.
import '../../src/css/tokens.css';
import '../../src/css/elements/divider.css';
import '../../src/css/elements/breadcrumb.css';

/** WCAG 1.4.3: body-size text keeps 4.5:1 against its background. */
const MIN_TEXT_CONTRAST = 4.5;

let host: HTMLElement | undefined;

afterEach(() => host?.remove());

const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

type Rgb = [number, number, number];

/**
 * Parse any CSS color (oklch, color-mix, light-dark…) into opaque sRGB. A canvas
 * keeps its previous `fillStyle` when handed a string it cannot parse, so seeding
 * it twice turns an unresolved token into a throw rather than a black pixel.
 */
function parse(color: string): Rgb {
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
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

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

// Tertiary text sits on the page, and on the overlay surface in menus, pickers
// and dialogs — a step lighter in dark mode, so the closest call.
const SURFACES = ['--l-color-surface', '--l-color-surface-overlay'] as const;
type Surface = (typeof SURFACES)[number];

/** Mount markup in a pane painted with one surface, in one color scheme. */
function mount(scheme: Scheme, surface: Surface, html: string) {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.style.backgroundColor = `var(${surface})`;
  host.innerHTML = html;
  document.body.append(host);
  return { pane: host, background: parse(getComputedStyle(host).backgroundColor) };
}

const TOKEN_CASES = SCHEMES.flatMap((scheme) =>
  SURFACES.map((surface) => [scheme, surface] as const),
);

describe('Tertiary text stays readable', () => {
  // The overlay consumers (the l-dropdown-group heading, the option suffix, the picker's
  // empty state) live in shadow roots and closed popovers; they all paint the
  // token as is, so the token itself is measured on their surface.
  it.each(TOKEN_CASES)(
    'keeps --l-color-text-tertiary at 4.5:1 in %s mode on %s (WCAG 1.4.3 / RGAA 3.2)',
    (scheme: Scheme, surface: Surface) => {
      const { pane, background } = mount(
        scheme,
        surface,
        `<span style="color: var(--l-color-text-tertiary)">Edited 2 min ago</span>`,
      );
      const text = parse(getComputedStyle(pane.firstElementChild!).color);

      expect(contrast(text, background)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(SCHEMES)(
    'keeps an l-divider label at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    (scheme: Scheme) => {
      const { pane } = mount(scheme, '--l-color-surface', `<l-divider label="Or"></l-divider>`);
      // The label paints its own surface over the line, so it is measured on it.
      const label = getComputedStyle(pane.firstElementChild!, '::after');

      expect(contrast(parse(label.color), parse(label.backgroundColor))).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST,
      );
    },
  );

  it.each(SCHEMES)(
    'keeps the current breadcrumb at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    (scheme: Scheme) => {
      const { pane, background } = mount(
        scheme,
        '--l-color-surface',
        `<nav class="l-breadcrumb" aria-label="Breadcrumb"><ol>
          <li><a href="#home">Home</a></li>
          <li><a aria-current="page">Settings</a></li>
        </ol></nav>`,
      );
      const current = pane.querySelector('[aria-current="page"]')!;

      expect(contrast(parse(getComputedStyle(current).color), background)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST,
      );
    },
  );
});
