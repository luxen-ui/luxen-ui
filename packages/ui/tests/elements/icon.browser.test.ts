import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/icon/index.js';
import { addCollection, setCustomIconLoader } from '../../src/html/elements/icon/index.js';
import type { Icon } from '../../src/html/elements/icon/icon.js';

// What l-icon draws when its name changes, cannot be found or is not a name at
// all, and what a screen reader gets from it: nothing while it is decoration,
// one named image once the page gives it a label. The glyphs come from a set
// registered here, so nothing is fetched from the Iconify servers.
// Shadow DOM, wrapping <iconify-icon>.

const PREFIX = 'luxen-a11y-set';

beforeAll(() => {
  // Any other name of the set is missing, without asking the network.
  setCustomIconLoader(() => null, PREFIX);
  addCollection({
    prefix: PREFIX,
    icons: {
      check: {
        body: '<path fill="currentColor" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/>',
      },
      cross: {
        body: '<path stroke="currentColor" stroke-width="2" d="M5 5l14 14M19 5 5 19"/>',
      },
    },
    width: 24,
    height: 24,
  });
});

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Icon> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-icon');
  const el = host.querySelector<Icon>('l-icon')!;
  await settle(el);
  return el;
}

async function settle(el: Icon) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

/** `iconify-icon` paints on its own queued check, not on our update cycle. */
function paintedSvg(icon: Icon): Promise<SVGElement> {
  const inner = icon.renderRoot.querySelector('iconify-icon');
  return vi.waitFor(() => {
    const svg = inner?.shadowRoot?.querySelector('svg');
    if (!svg) throw new Error('no <svg> painted yet');
    return svg as SVGElement;
  });
}

/** The glyph on the page, or `null` when the icon draws nothing. */
const glyphOf = (icon: Icon) =>
  icon.renderRoot.querySelector('iconify-icon')?.shadowRoot?.querySelector('svg') ?? null;

/** Runs a scenario that ends in a warning, and gives back what it said. */
async function warningsOf(run: () => Promise<void>): Promise<string[]> {
  const messages: string[] = [];
  const warn = vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
    messages.push(String(message));
  });
  try {
    await run();
    return messages;
  } finally {
    warn.mockRestore();
  }
}

/** Longer than the queued check `iconify-icon` paints on. */
const pause = () => new Promise((resolve) => setTimeout(resolve, 100));

describe('An icon whose name changes', () => {
  it('draws the icon of its new name', async () => {
    const el = await mount(`<l-icon name="${PREFIX}:check"></l-icon>`);
    await paintedSvg(el);
    el.name = `${PREFIX}:cross`;
    await vi.waitFor(() =>
      expect(glyphOf(el)!.querySelector('path')!.getAttribute('d')).toContain('M5 5l14 14'),
    );
  });

  for (const [title, name] of [
    ['is unknown', `${PREFIX}:unknown`],
    ['is emptied', ''],
    ['becomes undefined', undefined],
  ] as const) {
    it(`leaves no trace of the old icon when its name ${title}`, async () => {
      const el = await mount(`<l-icon name="${PREFIX}:check"></l-icon>`);
      await paintedSvg(el);
      await warningsOf(async () => {
        el.name = name as string;
        await pause();
      });
      expect(glyphOf(el)).toBeNull();
      expect(el.getBoundingClientRect().width).toBe(0);
    });
  }

  it('draws again once it gets a known name back', async () => {
    const el = await mount(`<l-icon name=""></l-icon>`);
    el.name = `${PREFIX}:check`;
    await settle(el);
    await paintedSvg(el);
  });
});

describe('A name that comes from user data', () => {
  const markup = JSON.stringify({
    body: '<image href="luxen-none:" onerror="window.luxenIconProbe()"/>',
    width: 24,
    height: 24,
  });

  // A framework binding passes a field of a JSON document as it is, whatever its type.
  for (const [title, name] of [
    ['a string', markup],
    ['an array', [markup]],
  ] as const) {
    it(`never runs the markup it holds, as ${title}`, async () => {
      const ran = vi.fn();
      Object.assign(window, { luxenIconProbe: ran });
      let el!: Icon;
      const warnings = await warningsOf(async () => {
        el = await mount('<l-icon></l-icon>');
        el.name = name as string;
        await pause();
      });
      Reflect.deleteProperty(window, 'luxenIconProbe');

      expect(ran).not.toHaveBeenCalled();
      expect(glyphOf(el)).toBeNull();
      expect(warnings).toHaveLength(1);
    });
  }

  it('draws nothing for a number, and still takes the next name', async () => {
    const el = await mount('<l-icon></l-icon>');
    await warningsOf(async () => {
      el.name = 42 as unknown as string;
      await el.updateComplete;
    });
    expect(glyphOf(el)).toBeNull();

    el.name = `${PREFIX}:check`;
    await settle(el);
    await paintedSvg(el);
  });
});

describe('An icon scrolled out of view', () => {
  it('keeps its glyph and its room, so the page keeps its height and prints whole', async () => {
    const el = await mount(
      `<div style="height: 300vh"></div><l-icon name="${PREFIX}:check" style="font-size: 48px"></l-icon>`,
    );
    await paintedSvg(el);
    // An intersection observer reports within a frame or two.
    await pause();

    expect(el.getBoundingClientRect().top).toBeGreaterThan(window.innerHeight);
    expect(glyphOf(el)).not.toBeNull();
    expect(el.getBoundingClientRect().height).toBe(48);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes nothing while it has no label: no role, and a hidden glyph (WCAG 1.1.1 / RGAA 1.2)', async () => {
      const el = await mount(`<button>Save <l-icon name="${PREFIX}:check"></l-icon></button>`);
      await paintedSvg(el);
      expect(page.getByRole('img').elements()).toHaveLength(0);
      expect(el.hasAttribute('role')).toBe(false);
      expect(el.renderRoot.querySelector('iconify-icon')!.getAttribute('aria-hidden')).toBe('true');
      // The button is named by its text alone.
      expect(page.getByRole('button', { name: 'Save', exact: true }).elements()).toHaveLength(1);
    });

    it('is one image named from its label (WCAG 1.1.1 / RGAA 1.1)', async () => {
      await mount(`<l-icon name="${PREFIX}:check" label="Saved"></l-icon>`);
      expect(page.getByRole('img', { name: 'Saved' }).elements()).toHaveLength(1);
    });

    it('names an icon-only button through its label (WCAG 4.1.2 / RGAA 11.9)', async () => {
      await mount(`<button><l-icon name="${PREFIX}:check" label="Save"></l-icon></button>`);
      expect(page.getByRole('button', { name: 'Save', exact: true }).elements()).toHaveLength(1);
    });

    it('follows the label when it changes, and stops being an image once it is removed', async () => {
      const el = await mount(`<l-icon name="${PREFIX}:check" label="Saved"></l-icon>`);
      el.label = 'Done';
      await settle(el);
      expect(page.getByRole('img', { name: 'Done' }).elements()).toHaveLength(1);

      el.label = undefined;
      await settle(el);
      expect(page.getByRole('img').elements()).toHaveLength(0);
      expect(el.hasAttribute('aria-label')).toBe(false);
    });

    it('keeps its name when the glyph cannot be loaded (WCAG 1.1.1 / RGAA 1.1)', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await mount(`<l-icon name="${PREFIX}:missing" label="Saved"></l-icon>`);
      expect(page.getByRole('img', { name: 'Saved' }).elements()).toHaveLength(1);
      warn.mockRestore();
    });
  });

  // An icon takes no keyboard input: there is no APG pattern to follow, so no
  // keyboard block — only the guarantee that nothing in it takes focus.
  describe('Focus management', () => {
    it('adds no tab stop', async () => {
      const el = await mount(`<l-icon name="${PREFIX}:check" label="Saved"></l-icon>`);
      const svg = await paintedSvg(el);
      expect(el.tabIndex).toBe(-1);
      expect(svg.hasAttribute('tabindex')).toBe(false);
    });
  });

  describe('Display', () => {
    it('takes the color of the text around it, so it has the same contrast (WCAG 1.4.11 / RGAA 3.3)', async () => {
      const el = await mount(
        `<p style="color: rgb(10, 20, 30)">Saved <l-icon name="${PREFIX}:check"></l-icon></p>`,
      );
      const svg = await paintedSvg(el);
      expect(getComputedStyle(el).color).toBe('rgb(10, 20, 30)');
      expect(getComputedStyle(svg.querySelector('path')!).fill).toBe('rgb(10, 20, 30)');
    });
  });
});
