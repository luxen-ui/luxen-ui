import { afterEach, describe, expect, it } from 'vite-plus/test';

// Component suites load no CSS, so this one pulls in the tokens and each skin it
// measures. It guards what axe cannot: its `color-contrast` rule only compares
// text to its background, never a control's border to the page around it.
import '../../src/css/tokens.css';
import '../../src/elements/checkbox/checkbox.css';
import '../../src/elements/radio/radio.css';
import '../../src/elements/input/input.css';
import '../../src/elements/textarea/textarea.css';
import '../../src/elements/select/select.css';
import '../../src/elements/prose-editor/prose-editor.css';
import '../../src/elements/prose-editor/index.js';
import '../../src/elements/combobox/index.js';
import '../../src/elements/period-picker/index.js';
import '../../src/elements/select/index.js';
import type { Select } from '../../src/elements/select/select.js';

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

// A field sits on the page surface, or on the overlay surface inside a dialog,
// drawer or popover — the closest call in dark mode, where it is a step lighter.
const SURFACES = ['--l-color-bg-surface', '--l-color-bg-surface-overlay'] as const;
type Surface = (typeof SURFACES)[number];

/** Mount markup in a pane painted with one surface, in one color scheme. */
function mount(scheme: Scheme, surface: Surface, html: string) {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.style.backgroundColor = `var(${surface})`;
  host.innerHTML = html;
  document.body.append(host);
  return {
    control: host.firstElementChild!,
    background: parse(getComputedStyle(host).backgroundColor),
  };
}

/** Wait for l-prose-editor to render its frame and editable area. */
async function settleEditor(el: Element) {
  const lit = el as Element & { updateComplete: Promise<unknown> };
  await customElements.whenDefined('l-prose-editor');
  await lit.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await lit.updateComplete;
}

const CONTROLS: Array<[string, string]> = [
  ['an input', `<input class="l-input" />`],
  ['a textarea', `<textarea class="l-textarea"></textarea>`],
  ['a select', `<select class="l-select"><option>One</option></select>`],
  ['an unchecked checkbox', `<input type="checkbox" class="l-checkbox" />`],
  ['an unchecked radio', `<input type="radio" class="l-radio" />`],
];

const CASES = SCHEMES.flatMap((scheme) =>
  SURFACES.flatMap((surface) =>
    CONTROLS.map(([name, html]) => [name, scheme, surface, html] as const),
  ),
);

const EDITOR_CASES = SCHEMES.flatMap((scheme) =>
  SURFACES.map((surface) => [scheme, surface] as const),
);

describe('A form control at rest shows where it is', () => {
  // The field's fill is the surface it sits on, so the border is the only thing
  // that marks the control out (WCAG 1.4.11 / RGAA 3.3).
  it.each(CASES)(
    'gives %s a border at 3:1 in %s mode on %s (WCAG 1.4.11 / RGAA 3.3)',
    (_name: string, scheme: Scheme, surface: Surface, html: string) => {
      const { control, background } = mount(scheme, surface, html);
      const border = parse(getComputedStyle(control).borderTopColor);

      expect(contrast(border, background)).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
    },
  );

  it.each(EDITOR_CASES)(
    'gives l-prose-editor a frame at 3:1 in %s mode on %s (WCAG 1.4.11 / RGAA 3.3)',
    async (scheme: Scheme, surface: Surface) => {
      const { control, background } = mount(
        scheme,
        surface,
        `<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`,
      );
      await settleEditor(control);
      // borderLeftColor: the edge shared with the toolbar is collapsed with a
      // `border-top: 0` shorthand, which resets that side's color.
      const frame = control.shadowRoot!.querySelector<HTMLElement>('[part="editor"]')!;
      const border = parse(getComputedStyle(frame).borderLeftColor);

      expect(contrast(border, background)).toBeGreaterThanOrEqual(MIN_BORDER_CONTRAST);
    },
  );
});

describe('A placeholder stays readable', () => {
  it.each(SCHEMES)(
    'keeps placeholder text at 4.5:1 against the field in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    (scheme: Scheme) => {
      const { control } = mount(
        scheme,
        '--l-color-bg-surface',
        `<input class="l-input" placeholder="Search" />`,
      );
      const placeholder = parse(getComputedStyle(control, '::placeholder').color);
      const field = parse(getComputedStyle(control).backgroundColor);

      expect(contrast(placeholder, field)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(SCHEMES)(
    'keeps the l-prose-editor placeholder at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    async (scheme: Scheme) => {
      const { control, background } = mount(
        scheme,
        '--l-color-bg-surface',
        `<l-prose-editor placeholder="Write something"></l-prose-editor>`,
      );
      await settleEditor(control);
      const empty = control.querySelector('.ProseMirror p.is-editor-empty')!;
      const placeholder = parse(getComputedStyle(empty, '::before').color);

      expect(contrast(placeholder, background)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );
});

// An invalid field paints a pale red under its text. It costs the placeholder a
// little contrast, so it can only be as strong as 4.5:1 allows.
describe('The text of an empty invalid field stays readable on its red background', () => {
  /** The contrast of an ink against the invalid background, once it is painted. */
  function contrastOnRed(ink: CSSStyleDeclaration, field: Element): number {
    const background = parse(getComputedStyle(field).backgroundColor);
    // Without the red, the ratio would be the one of a valid field.
    expect(background).not.toEqual(parse(getComputedStyle(host!).backgroundColor));
    return contrast(parse(ink.color), background);
  }

  it.each(
    SCHEMES.flatMap((scheme) =>
      [
        ['an input', `<input class="l-input" placeholder="Search" aria-invalid="true" />`],
        [
          'a textarea',
          `<textarea class="l-textarea" placeholder="Search" aria-invalid="true"></textarea>`,
        ],
      ].map(([name, html]) => [name, scheme, html] as const),
    ),
  )(
    'keeps the placeholder of %s at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    (_name: string, scheme: Scheme, html: string) => {
      const { control } = mount(scheme, '--l-color-bg-surface', html);

      expect(
        contrastOnRed(getComputedStyle(control, '::placeholder'), control),
      ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(SCHEMES)(
    'keeps the placeholder and the unit of an input group at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    (scheme: Scheme) => {
      const { control } = mount(
        scheme,
        '--l-color-bg-surface',
        `<l-input-group><input placeholder="0.00" aria-invalid="true" /><span>kg</span></l-input-group>`,
      );
      const placeholder = getComputedStyle(control.querySelector('input')!, '::placeholder');
      const unit = getComputedStyle(control.querySelector('span')!);

      expect(contrastOnRed(placeholder, control)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(contrastOnRed(unit, control)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(SCHEMES)(
    'keeps the l-select placeholder at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    async (scheme: Scheme) => {
      const { control } = mount(
        scheme,
        '--l-color-bg-surface',
        `<l-select required label="Country" placeholder="Choose a country"></l-select>`,
      );
      const select = control as Select;
      await select.updateComplete;
      select.reportValidity();
      await select.updateComplete;
      const root = select.shadowRoot!;
      const placeholder = getComputedStyle(root.querySelector('.placeholder')!);

      expect(contrastOnRed(placeholder, root.querySelector('.trigger')!)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST,
      );
    },
  );

  it.each(SCHEMES)(
    'keeps the l-combobox placeholder at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    async (scheme: Scheme) => {
      const { control } = mount(
        scheme,
        '--l-color-bg-surface',
        `<l-combobox label="Country" placeholder="Search a country" aria-invalid="true"></l-combobox>`,
      );
      await (control as Select).updateComplete;
      const root = control.shadowRoot!;
      const placeholder = getComputedStyle(root.querySelector('.input')!, '::placeholder');

      expect(contrastOnRed(placeholder, root.querySelector('.control')!)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST,
      );
    },
  );

  it.each(SCHEMES)(
    'keeps the l-period-picker placeholder at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    async (scheme: Scheme) => {
      const { control } = mount(
        scheme,
        '--l-color-bg-surface',
        `<l-period-picker label="Period" aria-invalid="true"></l-period-picker>`,
      );
      await (control as Select).updateComplete;
      const root = control.shadowRoot!;
      const placeholder = getComputedStyle(root.querySelector('.placeholder')!);

      expect(contrastOnRed(placeholder, root.querySelector('.trigger')!)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST,
      );
    },
  );

  it.each(SCHEMES)(
    'keeps the l-prose-editor placeholder at 4.5:1 in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    async (scheme: Scheme) => {
      const { control } = mount(
        scheme,
        '--l-color-bg-surface',
        `<l-prose-editor placeholder="Write something" aria-invalid="true"></l-prose-editor>`,
      );
      await settleEditor(control);
      const empty = control.querySelector('.ProseMirror p.is-editor-empty')!;
      const wrapper = control.shadowRoot!.querySelector('.wrapper')!;

      expect(contrastOnRed(getComputedStyle(empty, '::before'), wrapper)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST,
      );
    },
  );
});
