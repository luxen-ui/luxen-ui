import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/color-scheme-icon/index.js';
import { emulateReducedMotion } from './support/media.js';
import type { ColorSchemeIcon } from '../../src/elements/color-scheme-icon/color-scheme-icon.js';

// l-color-scheme-icon has no interaction of its own — it is a glyph. So these tests
// assert what a user and their screen reader actually get from it: which shape
// is drawn, whether it stays out of the accessibility tree, and that two of them
// on one page do not corrupt each other's mask. Its CSS is its own (shadow
// root), so computed styles are the real ones here.

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  document.documentElement.style.removeProperty('color-scheme');
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-color-scheme-icon');
  await settle();
  return host;
}

/** Lit has rendered, and the change from one glyph to the other is over. */
async function settle() {
  const icons = Array.from(host?.querySelectorAll<ColorSchemeIcon>('l-color-scheme-icon') ?? []);
  await Promise.all(icons.map((icon) => icon.updateComplete));
  // Reading a style starts the transitions a change has queued.
  for (const icon of icons) drawn(icon);
  for (const icon of icons) {
    for (const animation of icon.shadowRoot!.getAnimations()) animation.finish();
  }
  await new Promise((r) => setTimeout(r, 0));
}

function pageDeclares(colorScheme: string) {
  document.documentElement.style.colorScheme = colorScheme;
}

const icon = () => host.querySelector<ColorSchemeIcon>('l-color-scheme-icon')!;

/** The glyph on screen, from its shapes: a small disc and its dots, or a full disc and none. */
function drawn(el = icon()): string {
  const scale = (selector: string) =>
    Number(getComputedStyle(el.shadowRoot!.querySelector(selector)!).scale);
  const shapes = `${scale('.disc')} ${scale('.ray')}`;
  return { '0.56 1': 'sun', '1 0': 'moon' }[shapes] ?? shapes;
}

describe('A glyph showing the current scheme', () => {
  it('draws the sun when told the scheme is light, even on a dark page', async () => {
    pageDeclares('dark');
    await mount(`<l-color-scheme-icon scheme="light"></l-color-scheme-icon>`);
    expect(drawn()).toBe('sun');
  });

  it('draws the moon when told the scheme is dark, even on a light page', async () => {
    pageDeclares('light');
    await mount(`<l-color-scheme-icon scheme="dark"></l-color-scheme-icon>`);
    expect(drawn()).toBe('moon');
  });

  it('follows the page when it is told nothing', async () => {
    pageDeclares('dark');
    await mount(`<l-color-scheme-icon></l-color-scheme-icon>`);
    expect(drawn()).toBe('moon');
  });

  it('changes with the page, with nothing to wire', async () => {
    pageDeclares('light');
    await mount(`<l-color-scheme-icon></l-color-scheme-icon>`);
    expect(drawn()).toBe('sun');

    pageDeclares('dark');
    await settle();
    expect(drawn()).toBe('moon');

    pageDeclares('light');
    await settle();
    expect(drawn()).toBe('sun');
  });

  it('follows the section it sits in when that one sets its own scheme', async () => {
    pageDeclares('light');
    await mount(
      `<div style="color-scheme: dark"><l-color-scheme-icon></l-color-scheme-icon></div>`,
    );
    expect(drawn()).toBe('moon');
  });

  for (const value of ['', 'auto', 'system']) {
    it(`follows the page when the scheme is "${value}", which names neither glyph`, async () => {
      pageDeclares('dark');
      await mount(`<l-color-scheme-icon scheme="${value}"></l-color-scheme-icon>`);
      expect(drawn()).toBe('moon');
    });
  }

  it('changes glyph when an app sets the `scheme` property, and lets go when it clears it', async () => {
    pageDeclares('light');
    await mount(`<l-color-scheme-icon></l-color-scheme-icon>`);

    icon().scheme = 'dark';
    await settle();
    expect(drawn()).toBe('moon');

    icon().scheme = undefined;
    await settle();
    expect(drawn()).toBe('sun');
  });

  it('shows the right glyph at once, with no change played on load', async () => {
    pageDeclares('dark');
    host = document.createElement('div');
    host.innerHTML = `<l-color-scheme-icon></l-color-scheme-icon>`;
    document.body.append(host);
    await icon().updateComplete;

    expect(drawn()).toBe('moon');
    expect(icon().shadowRoot!.getAnimations()).toHaveLength(0);
  });

  it('writes nothing on its tag that a `[data-scheme]` rule of the page could match', async () => {
    await mount(`<l-color-scheme-icon scheme="dark"></l-color-scheme-icon>`);
    expect(icon().matches('[data-scheme]')).toBe(false);
  });

  it('centers the moon and its star in their box', async () => {
    // Read from the pixels: a shape inside a `<mask>` reports no box of its own.
    await mount(
      `<div style="width: 240px; background: white">
        <l-color-scheme-icon scheme="dark" style="--size: 240px; --color: black"></l-color-scheme-icon>
      </div>`,
    );
    const shot = await page.elementLocator(icon()).screenshot({ base64: true, save: false });
    const image = new Image();
    image.src = `data:image/png;base64,${typeof shot === 'string' ? shot : shot.base64}`;
    await image.decode();
    const { width, height } = image;
    const canvas = new OffscreenCanvas(width, height).getContext('2d')!;
    canvas.drawImage(image, 0, 0);
    const { data } = canvas.getImageData(0, 0, width, height);

    let [left, right, top, bottom] = [width, 0, height, 0];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4] > 127) continue;
        [left, right] = [Math.min(left, x), Math.max(right, x)];
        [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
      }
    }

    // Within 3% of the size; the crescent used to sit 16% to the left.
    expect(right).toBeGreaterThan(left);
    expect(Math.abs((left + right) / 2 / width - 0.5)).toBeLessThan(0.03);
    expect(Math.abs((top + bottom) / 2 / height - 0.5)).toBeLessThan(0.03);
  });

  it('draws all eight rays, in the SVG namespace where they can render', async () => {
    await mount(`<l-color-scheme-icon scheme="light"></l-color-scheme-icon>`);
    const rays = Array.from(icon().shadowRoot!.querySelectorAll('.ray'));

    expect(rays).toHaveLength(8);
    // A nested Lit template inside <svg> is parsed as HTML unless it is built
    // with the `svg` tag — the shapes then exist but paint nothing.
    for (const ray of rays) expect(ray.namespaceURI).toBe('http://www.w3.org/2000/svg');
  });

  it('stands the pointed rays upright, with the dots on the diagonals', async () => {
    await mount(`<l-color-scheme-icon scheme="light" style="--size: 240px"></l-color-scheme-icon>`);
    const box = icon().getBoundingClientRect();
    /** Degrees from the centre of the icon to that of each shape, clockwise from the right. */
    const directions = (selector: string) =>
      Array.from(icon().shadowRoot!.querySelectorAll(selector), (shape) => {
        const { x, y, width, height } = shape.getBoundingClientRect();
        const [dx, dy] = [
          x + width / 2 - box.x - box.width / 2,
          y + height / 2 - box.y - box.height / 2,
        ];
        return (Math.round((Math.atan2(dy, dx) * 180) / Math.PI) + 360) % 360;
      }).sort((a, b) => a - b);

    expect(directions('polygon.ray')).toEqual([0, 90, 180, 270]);
    expect(directions('circle.ray')).toEqual([45, 135, 225, 315]);
  });

  it('gathers the four points into one star, to the upper right of the moon', async () => {
    await mount(`<l-color-scheme-icon scheme="dark" style="--size: 240px"></l-color-scheme-icon>`);
    const box = icon().getBoundingClientRect();
    const points = Array.from(icon().shadowRoot!.querySelectorAll('polygon.ray'), (point) =>
      point.getBoundingClientRect(),
    );
    const left = Math.min(...points.map((point) => point.left));
    const right = Math.max(...points.map((point) => point.right));
    const top = Math.min(...points.map((point) => point.top));
    const bottom = Math.max(...points.map((point) => point.bottom));

    expect(points).toHaveLength(4);
    // As wide as it is tall, about a third of the icon, and inside it. Firefox
    // counts the stroke in the box, the others do not.
    expect(right - left).toBeCloseTo(bottom - top, 0);
    expect((right - left) / box.width).toBeLessThan(0.4);
    expect(left).toBeGreaterThan(box.left + box.width / 2);
    expect(right).toBeLessThan(box.right);
    expect(bottom).toBeLessThan(box.top + box.height / 2);
    expect(top).toBeGreaterThan(box.top);
  });

  it('gives each instance its own mask, so two glyphs cannot corrupt each other', async () => {
    await mount(`
      <l-color-scheme-icon scheme="light"></l-color-scheme-icon>
      <l-color-scheme-icon scheme="dark"></l-color-scheme-icon>`);

    const [first, second] = Array.from(
      host.querySelectorAll<ColorSchemeIcon>('l-color-scheme-icon'),
    );
    const firstMask = first.shadowRoot!.querySelector('mask')!;
    const secondMask = second.shadowRoot!.querySelector('mask')!;

    // Same id by design — shadow roots scope it. In light DOM the second would
    // win globally and both discs would render through one mask.
    expect(firstMask.id).toBe(secondMask.id);
    expect(firstMask.getRootNode()).not.toBe(secondMask.getRootNode());
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('stays out of the accessibility tree while it is decorative (WCAG 1.1.1 / RGAA 1.2)', async () => {
      await mount(`<l-color-scheme-icon scheme="dark"></l-color-scheme-icon>`);

      expect(icon().getAttribute('aria-hidden')).toBe('true');
      expect(icon().hasAttribute('role')).toBe(false);
    });

    it('becomes an image with a name when the author gives it one (WCAG 1.1.1 / RGAA 1.1)', async () => {
      await mount(`<l-color-scheme-icon
        scheme="dark"
        label="Dark theme"
      ></l-color-scheme-icon>`);

      const named = await page.getByRole('img', { name: 'Dark theme' }).elements();
      expect(named).toHaveLength(1);
      expect(icon().hasAttribute('aria-hidden')).toBe(false);
    });

    it('goes back to decorative when the name is removed', async () => {
      await mount(`<l-color-scheme-icon label="Dark theme"></l-color-scheme-icon>`);
      icon().removeAttribute('label');
      await settle();

      expect(icon().getAttribute('aria-hidden')).toBe('true');
      expect(icon().hasAttribute('role')).toBe(false);
      expect(icon().hasAttribute('aria-label')).toBe(false);
    });

    for (const role of ['role="img"', '']) {
      it(`keeps the name the page wrote itself, ${role ? 'with' : 'without'} a role (WCAG 1.1.1 / RGAA 1.1)`, async () => {
        await mount(`<l-color-scheme-icon ${role} aria-label="Dark theme"></l-color-scheme-icon>`);
        icon().scheme = 'dark';
        await settle();

        expect(await page.getByRole('img', { name: 'Dark theme' }).elements()).toHaveLength(1);
      });
    }

    for (const attribute of ['aria-label', 'aria-labelledby']) {
      it(`stays decorative when \`${attribute}\` is empty (WCAG 1.1.1 / RGAA 1.2)`, async () => {
        await mount(`<l-color-scheme-icon ${attribute}=" "></l-color-scheme-icon>`);

        expect(icon().getAttribute('aria-hidden')).toBe('true');
        expect(icon().hasAttribute('role')).toBe(false);
      });
    }
  });

  // A picture takes no keyboard input: there is no APG pattern to follow, so no
  // keyboard block — only the guarantee that nothing in it takes focus.
  describe('Focus management', () => {
    it('adds no tab stop', async () => {
      await mount(`<l-color-scheme-icon label="Dark theme"></l-color-scheme-icon>`);
      expect(icon().tabIndex).toBe(-1);
      expect(icon().shadowRoot!.querySelectorAll('[tabindex], a, button')).toHaveLength(0);
    });
  });

  describe('Display', () => {
    it('takes the color of the text around it, so it has the same contrast (WCAG 1.4.11 / RGAA 3.3)', async () => {
      await mount(
        `<p style="color: rgb(10, 20, 30)">Dark theme <l-color-scheme-icon scheme="dark"></l-color-scheme-icon></p>`,
      );
      const disc = icon().shadowRoot!.querySelector('.disc')!;
      expect(getComputedStyle(disc).fill).toBe('rgb(10, 20, 30)');
    });

    it('changes glyph without animating when reduced motion is asked (WCAG 2.3.3)', async () => {
      await mount(`<l-color-scheme-icon scheme="light"></l-color-scheme-icon>`);
      const parts = () =>
        ['svg', '.disc', '.biter', '.ray'].map((selector) => {
          const style = getComputedStyle(icon().shadowRoot!.querySelector(selector)!);
          return [style.transitionDuration, style.transitionDelay];
        });
      expect(parts()[0]).toEqual(['0.5s', '0s']);

      await emulateReducedMotion(true);
      try {
        expect(parts()).toEqual(Array.from({ length: 4 }, () => ['0s', '0s']));
      } finally {
        await emulateReducedMotion(false);
      }
    });
  });
});
