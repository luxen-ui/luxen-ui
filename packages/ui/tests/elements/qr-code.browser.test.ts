import decodeQR from 'qr/decode.js';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { cdp, page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/qr-code/index.js';
import type { QrCode } from '../../src/html/elements/qr-code/qr-code.js';

// Treats l-qr-code the way its two audiences do. A phone camera: the drawn SVG
// is rasterised and read back by a real QR decoder, with and without the area
// cleared for a logo. A screen-reader user: a named code is one image, an
// unnamed one is skipped. Shadow DOM.

/** The quiet zone of the standard, in modules, on each side of the code. */
const QUIET = 4;

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  vi.restoreAllMocks();
});

async function mount(html: string): Promise<QrCode> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-qr-code');
  const el = host.querySelector<QrCode>('l-qr-code')!;
  await settle(el);
  return el;
}

// One Lit cycle, then a macrotask: slotting a logo fires `slotchange`, which
// requests a second update.
async function settle(el: QrCode) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

const svgOf = (el: QrCode) => el.shadowRoot!.querySelector('svg');
const pathOf = (el: QrCode) => svgOf(el)!.querySelector('path')!.getAttribute('d')!;

/** Modules per side of the drawn code, quiet zone excluded. */
const modulesOf = (el: QrCode) => svgOf(el)!.viewBox.baseVal.width - QUIET * 2;

/**
 * What a camera reads. The SVG is redrawn black on white — the component suites
 * load no tokens, so the fills are set here — at 8px per module, then decoded.
 * A slotted logo is not painted: its area stays blank, which is how a decoder
 * sees an opaque logo.
 */
async function scan(el: QrCode): Promise<string> {
  const svg = svgOf(el)!.cloneNode(true) as SVGSVGElement;
  const side = svg.viewBox.baseVal.width * 8;
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', String(side));
  svg.setAttribute('height', String(side));
  svg.querySelector('rect')!.setAttribute('fill', '#fff');
  svg.querySelector('path')!.setAttribute('fill', '#000');

  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const context = canvas.getContext('2d')!;
  context.drawImage(image, 0, 0);
  return decodeQR(context.getImageData(0, 0, side, side));
}

/**
 * Chromium alone lets a test read its accessibility tree (through CDP), so the
 * tests that need it run there only.
 */
const itInChromium = it.skipIf(server.browser !== 'chromium');

/**
 * The names in the browser's own accessibility tree. The suite runs in an
 * iframe of the test runner, so every frame of the page is read.
 */
async function exposedNames(): Promise<string[]> {
  interface FrameTree {
    frame: { id: string };
    childFrames?: FrameTree[];
  }
  const session = cdp();
  const { frameTree } = (await session.send('Page.getFrameTree')) as { frameTree: FrameTree };
  const frameIds = (tree: FrameTree): string[] => [
    tree.frame.id,
    ...(tree.childFrames ?? []).flatMap(frameIds),
  ];

  type Tree = { nodes: { ignored: boolean; name?: { value: string } }[] };
  const trees = (await Promise.all(
    frameIds(frameTree).map((frameId) => session.send('Accessibility.getFullAXTree', { frameId })),
  )) as Tree[];

  return trees
    .flatMap(({ nodes }) => nodes)
    .filter((node) => !node.ignored && node.name?.value)
    .map((node) => node.name!.value);
}

const LOGO = `<span>A</span>`;

// ---------------------------------------------------------------------------
// Scanning
// ---------------------------------------------------------------------------

describe('A phone camera reads the value back from the code', () => {
  const values: [title: string, value: string][] = [
    ['a URL', 'https://example.com/pricing?plan=team'],
    ['digits only', '0123456789012345'],
    ['uppercase text', 'ACME-INVOICE-2042'],
    ['accented and non-Latin text', 'Café crème — 日本語'],
    ['Wi-Fi credentials', 'WIFI:T:WPA;S:Acme Guest;P:correct-horse;;'],
    ['a long value', 'https://example.com/'.padEnd(600, 'abcdefghij')],
  ];

  for (const [title, value] of values) {
    it(`reads ${title}`, async () => {
      const el = await mount(`<l-qr-code></l-qr-code>`);
      el.value = value;
      await settle(el);

      expect(await scan(el)).toBe(value);
    });
  }

  for (const level of ['L', 'M', 'Q', 'H']) {
    it(`reads a code at error correction ${level}`, async () => {
      const el = await mount(
        `<l-qr-code value="https://example.com" error-correction="${level}"></l-qr-code>`,
      );

      expect(await scan(el)).toBe('https://example.com');
    });
  }

  for (const size of ['0.1', '0.2', '0.25']) {
    it(`reads a code whose center is cleared for a logo at logo-size ${size}`, async () => {
      const el = await mount(
        `<l-qr-code value="https://example.com/pricing?plan=team" logo-size="${size}">${LOGO}</l-qr-code>`,
      );

      expect(await scan(el)).toBe('https://example.com/pricing?plan=team');
    });
  }

  // The smallest code, 21 modules, has the least data to spare: about a third of
  // these numbers were unreadable when the logo cleared 7 modules of it.
  for (const size of ['0.2', '0.25']) {
    it(`reads every asset number behind a logo at logo-size ${size}`, async () => {
      const el = await mount(`<l-qr-code logo-size="${size}">${LOGO}</l-qr-code>`);
      const numbers = Array.from({ length: 20 }, (_, i) => `PO-${4801 + i}`);
      const read: string[] = [];
      for (const number of numbers) {
        el.value = number;
        await settle(el);
        expect(modulesOf(el)).toBe(21);
        read.push(await scan(el).catch(() => 'unreadable'));
      }

      expect(read).toEqual(numbers);
    });
  }

  it('reads a number or a URL object set by a framework binding', async () => {
    const el = await mount(`<l-qr-code></l-qr-code>`);

    el.value = 48210937 as unknown as string;
    await settle(el);
    expect(await scan(el)).toBe('48210937');

    el.value = new URL('https://example.com/a') as unknown as string;
    await settle(el);
    expect(await scan(el)).toBe('https://example.com/a');
  });

  it('reads a text cut in the middle of an emoji', async () => {
    const el = await mount(`<l-qr-code></l-qr-code>`);

    el.value = 'Thanks 🎉'.slice(0, 8);
    await settle(el);

    expect(await scan(el)).toBe('Thanks \ufffd');
  });

  it('reads the new value after the value changes', async () => {
    const el = await mount(`<l-qr-code value="https://example.com/a"></l-qr-code>`);

    el.value = 'https://example.com/b';
    await settle(el);

    expect(await scan(el)).toBe('https://example.com/b');
  });
});

// ---------------------------------------------------------------------------
// What is drawn
// ---------------------------------------------------------------------------

describe('l-qr-code draws only what can be scanned', () => {
  it('draws nothing without a value', async () => {
    const el = await mount(`<l-qr-code></l-qr-code>`);

    expect(svgOf(el)).toBeNull();
  });

  it('removes the code when the value is emptied', async () => {
    const el = await mount(`<l-qr-code value="https://example.com"></l-qr-code>`);

    el.value = '';
    await settle(el);

    expect(svgOf(el)).toBeNull();
  });

  it('draws nothing, and says why, for a value too long for a QR code', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await mount(`<l-qr-code></l-qr-code>`);

    el.value = 'x'.repeat(3000);
    await settle(el);

    expect(svgOf(el)).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toContain('too long');
  });

  it('says so when the logo is what makes the value too long', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await mount(`<l-qr-code></l-qr-code>`);

    el.value = 'x'.repeat(1500);
    await settle(el);
    expect(svgOf(el)).not.toBeNull();

    el.insertAdjacentHTML('beforeend', LOGO);
    await settle(el);

    expect(svgOf(el)).toBeNull();
    expect(warn.mock.calls[0][0]).toContain('logo');
  });

  it('surrounds the code with the 4-module quiet zone of the standard', async () => {
    const el = await mount(`<l-qr-code value="https://example.com"></l-qr-code>`);
    const coordinates = [...pathOf(el).matchAll(/M(\d+),(\d+)/g)].flatMap(([, x, y]) => [+x, +y]);

    // The finder patterns sit in the corners: the first dark module is at 4,4.
    expect(Math.min(...coordinates)).toBe(QUIET);
    expect(Math.max(...coordinates)).toBe(QUIET + modulesOf(el) - 1);
  });

  it('falls back to error correction M for an unknown level', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com" error-correction="Z"></l-qr-code>`,
    );
    const reference = await mount(
      `<l-qr-code value="https://example.com" error-correction="M"></l-qr-code>`,
    );

    expect(pathOf(el)).toBe(pathOf(reference));
  });

  it('goes back to error correction M once the attribute is removed', async () => {
    const VALUE = 'https://example.com/pricing?plan=team';
    const reference = await mount(`<l-qr-code value="${VALUE}"></l-qr-code>`);
    const expected = pathOf(reference);
    const el = await mount(`<l-qr-code value="${VALUE}" error-correction="H"></l-qr-code>`);
    expect(pathOf(el)).not.toBe(expected);

    el.removeAttribute('error-correction');
    await settle(el);
    expect(pathOf(el)).toBe(expected);

    el.errorCorrection = undefined as unknown as QrCode['errorCorrection'];
    await settle(el);
    expect(pathOf(el)).toBe(expected);
  });

  it('reads the error correction level in any case', async () => {
    const el = await mount(
      `<l-qr-code value="https://example.com" error-correction="h"></l-qr-code>`,
    );
    const reference = await mount(
      `<l-qr-code value="https://example.com" error-correction="H"></l-qr-code>`,
    );

    expect(pathOf(el)).toBe(pathOf(reference));
  });
});

// ---------------------------------------------------------------------------
// Logo
// ---------------------------------------------------------------------------

describe('l-qr-code makes room for a slotted logo', () => {
  const VALUE = 'https://example.com/pricing?plan=team';

  /**
   * Whether any dark module is drawn in the 3×3 modules at the middle of the
   * code — the area even the smallest logo clears. One module alone may be
   * light; nine in a row of a masked code are not.
   */
  const drawsItsCenter = (el: QrCode) => {
    const center = QUIET + (modulesOf(el) - 1) / 2;
    const near = (n: number) => Math.abs(n - center) <= 1;
    return [...pathOf(el).matchAll(/M(\d+),(\d+)h(\d+)/g)].some(
      ([, x, y, width]) => near(+y) && +x <= center + 1 && +x + +width > center - 1,
    );
  };

  it('clears the modules behind the logo', async () => {
    const el = await mount(`<l-qr-code value="${VALUE}">${LOGO}</l-qr-code>`);
    const hidden = el.shadowRoot!.querySelector<HTMLElement>('[part="logo"]')!.hidden;

    expect(drawsItsCenter(el)).toBe(false);
    expect(hidden).toBe(false);
  });

  it('raises the error correction, so the code grows to stay readable', async () => {
    const plain = await mount(`<l-qr-code value="${VALUE}" error-correction="L"></l-qr-code>`);
    const plainModules = modulesOf(plain);
    const withLogo = await mount(
      `<l-qr-code value="${VALUE}" error-correction="L">${LOGO}</l-qr-code>`,
    );

    expect(modulesOf(withLogo)).toBeGreaterThan(plainModules);
  });

  it('clears a larger area for a larger logo-size', async () => {
    const small = await mount(`<l-qr-code value="${VALUE}" logo-size="0.1">${LOGO}</l-qr-code>`);
    const smallPath = pathOf(small).length;
    const large = await mount(`<l-qr-code value="${VALUE}" logo-size="0.25">${LOGO}</l-qr-code>`);

    expect(pathOf(large).length).toBeLessThan(smallPath);
  });

  it('treats a logo-size above 0.25 as 0.25', async () => {
    const capped = await mount(`<l-qr-code value="${VALUE}" logo-size="0.25">${LOGO}</l-qr-code>`);
    const cappedPath = pathOf(capped);
    const tooLarge = await mount(`<l-qr-code value="${VALUE}" logo-size="0.8">${LOGO}</l-qr-code>`);

    expect(pathOf(tooLarge)).toBe(cappedPath);
  });

  it('redraws around a logo added after the code', async () => {
    const el = await mount(`<l-qr-code value="${VALUE}"></l-qr-code>`);
    expect(drawsItsCenter(el)).toBe(true);

    el.insertAdjacentHTML('beforeend', LOGO);
    await settle(el);

    expect(drawsItsCenter(el)).toBe(false);
    expect(await scan(el)).toBe(VALUE);
  });

  it('draws the full code again once the logo is removed', async () => {
    const el = await mount(`<l-qr-code value="${VALUE}">${LOGO}</l-qr-code>`);

    el.replaceChildren();
    await settle(el);

    expect(drawsItsCenter(el)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes a labelled code as one named image (WCAG 1.1.1 / RGAA 1.1)', async () => {
      await mount(`<l-qr-code value="https://example.com" label="Acme website"></l-qr-code>`);

      expect(page.getByRole('img', { name: 'Acme website' }).elements()).toHaveLength(1);
    });

    it('never reads the encoded value as the name', async () => {
      await mount(`<l-qr-code value="https://example.com" label="Acme website"></l-qr-code>`);

      expect(page.getByRole('img', { name: 'https://example.com' }).elements()).toHaveLength(0);
    });

    it('follows the label when it changes', async () => {
      const el = await mount(
        `<l-qr-code value="https://example.com" label="Acme website"></l-qr-code>`,
      );

      el.label = 'Acme pricing';
      await settle(el);

      expect(page.getByRole('img', { name: 'Acme pricing' }).elements()).toHaveLength(1);
    });

    it('hides an unlabelled code, leaving the link beside it as the way in', async () => {
      await mount(
        `<l-qr-code value="https://example.com"></l-qr-code>
         <a href="https://example.com">Open the Acme website</a>`,
      );

      expect(page.getByRole('img').elements()).toHaveLength(0);
      expect(page.getByRole('link', { name: 'Open the Acme website' }).elements()).toHaveLength(1);
    });

    it('stops being an image once its label is removed', async () => {
      const el = await mount(
        `<l-qr-code value="https://example.com" label="Acme website"></l-qr-code>`,
      );

      el.label = '';
      await settle(el);

      expect(page.getByRole('img').elements()).toHaveLength(0);
      expect(el.hasAttribute('aria-label')).toBe(false);
    });

    it('is no image while there is no code to see (WCAG 1.1.1 / RGAA 1.1)', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await mount(`<l-qr-code label="Acme website"></l-qr-code>`);

      expect(page.getByRole('img').elements()).toHaveLength(0);

      el.value = 'x'.repeat(3000);
      await settle(el);

      expect(page.getByRole('img').elements()).toHaveLength(0);

      el.value = 'https://example.com';
      await settle(el);

      expect(page.getByRole('img', { name: 'Acme website' }).elements()).toHaveLength(1);
    });

    it('drops the name it gave once its label is removed, keeping an authored role', async () => {
      const el = await mount(
        `<l-qr-code role="img" value="https://example.com" label="Acme website"></l-qr-code>`,
      );

      el.label = '';
      await settle(el);

      expect(el.hasAttribute('aria-label')).toBe(false);
      expect(el.getAttribute('role')).toBe('img');
    });

    it('leaves an authored aria-label alone', async () => {
      const el = await mount(
        `<l-qr-code aria-label="Acme website QR code" value="https://example.com"></l-qr-code>`,
      );

      expect(el.getAttribute('aria-label')).toBe('Acme website QR code');
    });

    it('is an image when the page names it itself, instead of with a label', async () => {
      const el = await mount(
        `<h2 id="qr-heading">Acme app QR code</h2>
         <l-qr-code aria-label="Acme website QR code" label="Ignored" value="https://example.com"></l-qr-code>`,
      );
      expect(page.getByRole('img', { name: 'Acme website QR code' }).elements()).toHaveLength(1);

      el.setAttribute('aria-labelledby', 'qr-heading');
      await settle(el);
      expect(page.getByRole('img', { name: 'Acme app QR code' }).elements()).toHaveLength(1);

      el.removeAttribute('aria-labelledby');
      el.removeAttribute('aria-label');
      await settle(el);
      expect(page.getByRole('img', { name: 'Ignored' }).elements()).toHaveLength(1);
    });

    it('stays decorative when the page says so, whatever its label', async () => {
      const el = await mount(
        `<l-qr-code role="presentation" value="https://example.com" label="Acme website"></l-qr-code>`,
      );

      expect(el.hasAttribute('aria-label')).toBe(false);
      expect(page.getByRole('img').elements()).toHaveLength(0);
    });

    it('follows the label of a copied code', async () => {
      const el = await mount(
        `<l-qr-code value="https://example.com" label="Acme website"></l-qr-code>`,
      );
      const copy = el.cloneNode(true) as QrCode;
      el.replaceWith(copy);
      await settle(copy);

      copy.label = 'Acme pricing';
      await settle(copy);
      expect(page.getByRole('img', { name: 'Acme pricing' }).elements()).toHaveLength(1);

      copy.label = '';
      await settle(copy);
      expect(page.getByRole('img').elements()).toHaveLength(0);
    });

    itInChromium('keeps the logo out of the accessibility tree: it is decoration', async () => {
      await mount(
        `<l-qr-code value="https://example.com" label="Acme website">
           <img alt="Acme logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
         </l-qr-code>`,
      );

      // Asked of the browser itself: the logo is hidden by its place in the
      // flat tree (a slot inside an aria-hidden wrapper), which the role
      // queries, working from the DOM, do not follow.
      const exposed = await exposedNames();

      expect(exposed).toContain('Acme website');
      expect(exposed).not.toContain('Acme logo');
    });

    itInChromium('keeps the logo of an unlabelled code hidden too', async () => {
      await mount(
        `<l-qr-code value="https://example.com">
           <img alt="Acme logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
         </l-qr-code>
         <a href="https://example.com">Open the Acme website</a>`,
      );

      const exposed = await exposedNames();

      expect(exposed).toContain('Open the Acme website');
      expect(exposed).not.toContain('Acme logo');
    });
  });

  // An image takes no keyboard input: there is no APG pattern to follow, so no
  // keyboard block — only the guarantee that nothing in it takes focus.
  describe('Focus management', () => {
    it('adds no tab stop', async () => {
      const el = await mount(
        `<l-qr-code value="https://example.com" label="Acme website"></l-qr-code>`,
      );

      expect(el.tabIndex).toBe(-1);
      expect(el.shadowRoot!.querySelectorAll('[tabindex], a, button')).toHaveLength(0);
    });
  });
});
