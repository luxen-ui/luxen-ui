import { afterEach, describe, expect, it } from 'vite-plus/test';

// Component suites load no CSS, so this one pulls in the tokens and each skin it
// measures. It guards what axe cannot: its `color-contrast` rule only compares
// text to its background, never a control's border to the page around it.
import '../../src/css/tokens.css';
import '../../src/css/elements/checkbox.css';
import '../../src/css/elements/radio.css';
import '../../src/css/elements/input.css';
import '../../src/css/elements/textarea.css';
import '../../src/css/elements/select.css';

/** WCAG 1.4.11: what identifies a control keeps 3:1 against adjacent colors. */
const MIN_BORDER_CONTRAST = 3;

/** WCAG 1.4.3: placeholder text is text, so it keeps 4.5:1. */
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

/** Mount markup in a pane painted with the page surface, in one color scheme. */
function mount(scheme: Scheme, html: string): { control: Element; surface: Rgb } {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.style.backgroundColor = 'var(--l-color-surface)';
  host.innerHTML = html;
  document.body.append(host);
  return {
    control: host.firstElementChild!,
    surface: parse(getComputedStyle(host).backgroundColor),
  };
}

const CONTROLS: Array<[string, string]> = [
  ['an input', `<input class="l-input" />`],
  ['a textarea', `<textarea class="l-textarea"></textarea>`],
  ['a select', `<select class="l-select"><option>One</option></select>`],
  ['an unchecked checkbox', `<input type="checkbox" class="l-checkbox" />`],
  ['an unchecked radio', `<input type="radio" class="l-radio" />`],
];

const CASES = SCHEMES.flatMap((scheme) =>
  CONTROLS.map(([name, html]) => [name, scheme, html] as const),
);

describe('A form control at rest shows where it is', () => {
  // The field's fill is the page surface, so the border is the only thing that
  // marks the control out (WCAG 1.4.11 / RGAA 3.3).
  it.each(CASES)(
    'gives %s a border at 3:1 against the surface in %s mode (WCAG 1.4.11 / RGAA 3.3)',
    (_name: string, scheme: Scheme, html: string) => {
      const { control, surface } = mount(scheme, html);
      const border = parse(getComputedStyle(control).borderTopColor);

      expect(contrast(border, surface)).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
    },
  );
});

describe('A placeholder stays readable', () => {
  it.each(SCHEMES)(
    'keeps placeholder text at 4.5:1 against the field in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    (scheme: Scheme) => {
      const { control } = mount(scheme, `<input class="l-input" placeholder="Search" />`);
      const placeholder = parse(getComputedStyle(control, '::placeholder').color);
      const field = parse(getComputedStyle(control).backgroundColor);

      expect(contrast(placeholder, field)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );
});
