import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import '../../src/html/elements/icon/index.js';
import { addIcon } from '../../src/html/elements/icon/index.js';
import type { Icon } from '../../src/html/elements/icon/icon.js';

// Where the glyph lands when a consumer sets `display` on the icon itself — a
// Tailwind habit (`hidden md:block`, `block size-4`). The glyph must stay a
// 1em box with nothing under it, so a centring parent centres the glyph and
// not a line box around it. The icon's own shadow styles come with the
// element; no stylesheet is needed.

addIcon('luxen-display:dot', {
  body: '<circle cx="12" cy="12" r="8" fill="currentColor"/>',
  width: 24,
  height: 24,
});

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(markup: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.style.cssText = 'font-size: 14px; line-height: 20px';
  host.innerHTML = markup;
  document.body.append(host);
  const icon = host.querySelector<Icon>('l-icon')!;
  await icon.updateComplete;
  const inner = icon.renderRoot.querySelector('iconify-icon')!;
  await vi.waitFor(() => {
    if (!inner.shadowRoot?.querySelector('svg')) throw new Error('no <svg> painted yet');
  });
  return host;
}

const svgOf = (icon: Element) =>
  (icon as Icon).renderRoot
    .querySelector('iconify-icon')!
    .shadowRoot!.querySelector('svg')!
    .getBoundingClientRect();

const middle = (rect: DOMRect) => rect.top + rect.height / 2;
const centre = (rect: DOMRect) => rect.left + rect.width / 2;
const showing = (display: string) => (display ? `display: ${display}` : 'no display set');

describe('An icon in a centring row', () => {
  for (const display of ['', 'inline', 'block', 'inline-block', 'flex', 'inline-flex', 'grid']) {
    it(`centres its glyph with ${showing(display)}`, async () => {
      const root = await mount(
        `<div style="display: flex; align-items: center; height: 40px">
          <l-icon name="luxen-display:dot" style="${display ? `display: ${display}` : ''}"></l-icon>
        </div>`,
      );
      const row = root.firstElementChild!.getBoundingClientRect();
      const icon = root.querySelector('l-icon')!;

      expect(svgOf(icon).height).toBe(14);
      expect(middle(svgOf(icon))).toBeCloseTo(middle(row), 1);
      // No line box around the glyph: the icon is exactly its glyph's height.
      expect(icon.getBoundingClientRect().height).toBe(14);
    });
  }
});

describe('An icon made larger than its glyph', () => {
  for (const display of ['', 'flex', 'inline-flex', 'grid']) {
    it(`centres its glyph in its box with ${showing(display)}`, async () => {
      const root = await mount(
        `<l-icon
          name="luxen-display:dot"
          style="width: 24px; height: 24px; ${display ? `display: ${display}` : ''}"
        ></l-icon>`,
      );
      const box = root.querySelector('l-icon')!.getBoundingClientRect();
      const glyph = svgOf(root.querySelector('l-icon')!);

      expect(box.height).toBe(24);
      expect(middle(glyph)).toBeCloseTo(middle(box), 1);
      expect(centre(glyph)).toBeCloseTo(centre(box), 1);
    });
  }

  // A block is only centred vertically: centring it across would also move an
  // icon set `block` above a heading to the middle of its card.
  for (const display of ['block', 'inline-block']) {
    it(`centres its glyph vertically, at the start across, with ${showing(display)}`, async () => {
      const root = await mount(
        `<l-icon name="luxen-display:dot" style="width: 24px; height: 24px; display: ${display}"></l-icon>`,
      );
      const box = root.querySelector('l-icon')!.getBoundingClientRect();
      const glyph = svgOf(root.querySelector('l-icon')!);

      expect(box.height).toBe(24);
      expect(middle(glyph)).toBeCloseTo(middle(box), 1);
      expect(glyph.left).toBeCloseTo(box.left, 1);
    });
  }
});

describe('An icon in running text', () => {
  // `inline` and `contents` are left out: the block glyph cannot sit in a line
  // of text, a documented limit.
  for (const display of ['', 'inline-block', 'inline-flex']) {
    it(`stays on the line of its text with ${showing(display)}`, async () => {
      const root = await mount(
        `<p style="margin: 0">Before
          <l-icon name="luxen-display:dot" style="${display ? `display: ${display}` : ''}"></l-icon>
          after</p>
        <p style="margin: 0">Before after</p>`,
      );
      // Compared with the same line without the icon. Firefox on macOS rounds
      // the baseline to half a pixel, so the icon line can read 0.5px taller.
      const [line, plain] = Array.from(root.children, (p) => p.getBoundingClientRect());

      expect(Math.abs(line.height - plain.height)).toBeLessThanOrEqual(0.5);
      expect(svgOf(root.querySelector('l-icon')!).height).toBe(14);
    });

    it(`sits on the text baseline with ${showing(display)}`, async () => {
      const root = await mount(
        `<p style="margin: 0">Before
          <l-icon name="luxen-display:dot" style="${display ? `display: ${display}` : ''}"></l-icon>
          <span style="display: inline-block; width: 0; height: 0"></span>
        </p>`,
      );
      // A zero-size inline-block sits with its bottom edge on the baseline.
      const baseline = root.querySelector('span')!.getBoundingClientRect().bottom;

      expect(svgOf(root.querySelector('l-icon')!).bottom).toBeCloseTo(baseline, 1);
    });
  }
});
