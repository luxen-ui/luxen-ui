import { afterEach, describe, expect, it } from 'vite-plus/test';

// Component suites load no CSS, so this one pulls in the tokens. axe only
// compares text to its background, never a glyph drawn as a mask.
import '../../src/css/tokens.css';
import '../../src/elements/data-table/index.js';
import type { DataTable } from '../../src/elements/data-table/index.js';

/** WCAG 1.4.11: a glyph that tells a control keeps 3:1 against its background. */
const MIN_GLYPH_CONTRAST = 3;

let el: DataTable | undefined;

afterEach(() => el?.remove());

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

describe('The sort glyph shows before a column is sorted', () => {
  it.each(['light', 'dark'])(
    'keeps the unsorted glyph at 3:1 on the header in %s mode (WCAG 1.4.11 / RGAA 3.3)',
    async (scheme: string) => {
      el = document.createElement('l-data-table') as DataTable;
      el.label = 'Products';
      el.style.colorScheme = scheme;
      el.columns = [{ accessorKey: 'name', header: 'Name' }];
      el.data = [{ name: 'Desk lamp' }];
      document.body.append(el);
      await el.updateComplete;

      const header = el.shadowRoot!.querySelector('th')!;
      expect(header.hasAttribute('aria-sort')).toBe(false);
      const glyph = getComputedStyle(header.querySelector('button')!, '::after');
      const fill = getComputedStyle(header);

      expect(
        contrast(parse(glyph.backgroundColor), parse(fill.backgroundColor)),
      ).toBeGreaterThanOrEqual(MIN_GLYPH_CONTRAST);
    },
  );
});

describe('A picked value of a column filter looks like a checked row', () => {
  it('draws its check with the same shape and color', async () => {
    el = document.createElement('l-data-table') as DataTable;
    el.label = 'Products';
    el.selection = 'multiple';
    el.style.setProperty('--l-form-control-checkmark-icon', 'url(data:,custom)');
    el.style.setProperty('--l-form-control-activated-content-color', 'rgb(1, 2, 3)');
    el.columns = [{ accessorKey: 'status', header: 'Status', meta: { filter: 'select' } }];
    el.data = [{ status: 'Active' }];
    document.body.append(el);
    await el.updateComplete;

    const option = el.shadowRoot!.querySelector('.filter-option')!;
    option.toggleAttribute('checked', true);
    const row = el.shadowRoot!.querySelector<HTMLInputElement>('tbody input')!;
    row.checked = true;

    const [picked, checked] = [option.shadowRoot!.querySelector('[part="check"]')!, row].map(
      (box) => getComputedStyle(box, '::before'),
    );
    expect(picked.maskImage).toContain('data:,custom');
    expect(checked.maskImage).toContain('data:,custom');
    expect(picked.backgroundColor).toBe('rgb(1, 2, 3)');
    expect(checked.backgroundColor).toBe('rgb(1, 2, 3)');
  });
});
