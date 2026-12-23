import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import '../../src/html/elements/icon/index.js';
import { addCollection, addIcon, setCustomIconLoader } from '../../src/html/elements/icon/index.js';
import type { Icon } from '../../src/html/elements/icon/icon.js';

// A prefix that is deliberately not an Iconify collection: if this renders, it
// rendered from local storage and not from the CDN. The whole point of the
// re-export is that the *element's* storage is the one being written to — a
// consumer reaching for `@iconify/vue`'s addCollection writes to a different
// copy of the module and gets a silent 0px box.
const PREFIX = 'luxen-test-set';

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(name: string): Promise<Icon> {
  host = document.createElement('div');
  host.innerHTML = `<l-icon name="${name}"></l-icon>`;
  document.body.append(host);
  const icon = host.firstElementChild as Icon & { updateComplete: Promise<unknown> };
  await customElements.whenDefined('l-icon');
  await icon.updateComplete;
  return icon;
}

/** `iconify-icon` paints on its own queued check, not on our update cycle. */
function paintedSvg(icon: Icon): Promise<SVGElement> {
  return vi.waitFor(() => {
    const svg = icon.renderRoot.querySelector('iconify-icon')?.shadowRoot?.querySelector('svg');
    if (!svg) throw new Error('no <svg> painted yet');
    return svg as SVGElement;
  });
}

describe('A consumer ships an icon set that is not on the Iconify CDN', () => {
  it('renders it once the collection is registered through this package', async () => {
    expect(
      addCollection({
        prefix: PREFIX,
        width: 24,
        height: 24,
        icons: { dot: { body: '<circle cx="12" cy="12" r="8" fill="currentColor"/>' } },
      }),
    ).toBe(true);

    const icon = await mount(`${PREFIX}:dot`);
    await paintedSvg(icon);

    expect(icon.getBoundingClientRect().width).toBeGreaterThan(0);
  });
});

describe('A consumer registers icons after the page has drawn', () => {
  const DOT = {
    body: '<circle cx="12" cy="12" r="8" fill="currentColor"/>',
    width: 24,
    height: 24,
  };

  /** An icon already on the page, and already known to be missing. */
  async function mountMissing(prefix: string): Promise<Icon> {
    setCustomIconLoader(() => null, prefix);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const icon = await mount(`${prefix}:dot`);
      await vi.waitFor(() => expect(warn).toHaveBeenCalled());
      await icon.updateComplete;
      return icon;
    } finally {
      warn.mockRestore();
    }
  }

  it('draws the icons that were waiting for a set', async () => {
    const icon = await mountMissing('luxen-late-set');
    addCollection({ prefix: 'luxen-late-set', icons: { dot: DOT } });
    await icon.updateComplete;
    await paintedSvg(icon);
  });

  it('draws the ones waiting for a single icon', async () => {
    const icon = await mountMissing('luxen-late-icon');
    addIcon('luxen-late-icon:dot', DOT);
    await icon.updateComplete;
    await paintedSvg(icon);
  });

  it('draws an icon that was out of the page meanwhile, once it is back', async () => {
    const icon = await mountMissing('luxen-late-away');
    icon.remove();
    addCollection({ prefix: 'luxen-late-away', icons: { dot: DOT } });
    host.append(icon);
    await icon.updateComplete;
    await paintedSvg(icon);
  });

  // Behind a firewall, a request hangs for many seconds before it fails.
  describe('while the request for them hangs', () => {
    async function mountLoading(prefix: string): Promise<Icon> {
      setCustomIconLoader(() => new Promise<null>(() => {}), prefix);
      const icon = await mount(`${prefix}:dot`);
      // `iconify-icon` asks for its data on a queued check.
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(icon.matches(':state(loading)')).toBe(true);
      return icon;
    }

    it('draws the icon without waiting for the answer, and keeps its room', async () => {
      const icon = await mountLoading('luxen-hung-set');
      addCollection({ prefix: 'luxen-hung-set', icons: { dot: DOT } });
      await icon.updateComplete;
      expect(icon.getBoundingClientRect().width).toBeGreaterThan(0);

      await paintedSvg(icon);
      await vi.waitFor(() => expect(icon.matches(':state(loading)')).toBe(false));
      expect(icon.renderRoot.querySelectorAll('iconify-icon')).toHaveLength(1);
    });

    it('draws an icon that was out of the page meanwhile, once it is back', async () => {
      const icon = await mountLoading('luxen-hung-away');
      icon.remove();
      addCollection({ prefix: 'luxen-hung-away', icons: { dot: DOT } });
      host.append(icon);
      await paintedSvg(icon);
    });
  });
});
