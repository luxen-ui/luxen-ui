import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/deferred-links/index.js';
import { encode } from '../../src/html/elements/deferred-links/encoding.js';
import { canTapWithFinger, tapWithFinger } from './support/touch.js';
import { tabInto, userEvent } from './support/user-event.js';

// A deferred link (`a[data-deferred-to]`) keeps its destination out of the
// `href` until a person reaches it. The suite checks the `href` a person (and their browser's
// status bar, context menu, middle click) would get, and that the link stays a
// link throughout. Destinations are same-page fragments so that following one
// does not navigate the test frame away.

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  history.replaceState(null, '', location.pathname + location.search);
  vi.restoreAllMocks();
});

const linkHtml = (name: string, destination: string, fallback = '#') =>
  `<a href="${fallback}" data-deferred-to="${encode(destination)}">${name}</a>`;

function mount(html: string): HTMLElement {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  // Nothing to wait for: the module listens on the document from its import.
  return host;
}

// Safari on macOS leaves links out of the Tab order unless the system's
// keyboard navigation setting is on, and so does Playwright's WebKit there.
const tabSkipsLinks = server.browser === 'webkit' && navigator.platform.startsWith('Mac');

const link = (name: string) =>
  page.getByRole('link', { name, exact: true }).element() as HTMLAnchorElement;

describe('A link keeps its destination out of the HTML', () => {
  it('serves the fallback href and the encoded destination before anyone reaches it', async () => {
    mount(linkHtml('Acme', '#acme', '/go/acme'));
    expect(link('Acme').getAttribute('href')).toBe('/go/acme');
    expect(link('Acme').getAttribute('data-deferred-to')).toBe(encode('#acme'));
  });
});

describe('A mouse user gets the real destination', () => {
  it('reveals it on hover', async () => {
    mount(linkHtml('Acme', '#acme'));
    await userEvent.hover(link('Acme'));
    expect(link('Acme').getAttribute('href')).toBe('#acme');
    expect(link('Acme').hasAttribute('data-deferred-to')).toBe(false);
  });

  it('follows the real destination on click', async () => {
    mount(linkHtml('Acme', '#acme'));
    await userEvent.click(link('Acme'));
    expect(location.hash).toBe('#acme');
  });

  // `auxclick` and `contextmenu` are the last events before the browser reads the
  // `href`: to open the new tab, and to fill "Copy link address". Both are
  // canceled, so the test leaves no tab and no menu open.
  it.each([
    ['a middle click opens it in a new tab', 'auxclick', 'middle'],
    ['a right click opens the context menu', 'contextmenu', 'right'],
  ] as const)(
    'has it in place when %s',
    async (_: string, type: string, button: 'middle' | 'right') => {
      mount(linkHtml('Acme', '#acme'));
      let hrefAtEvent: string | null = null;
      host.addEventListener(type, (event) => {
        event.preventDefault();
        hrefAtEvent = link('Acme').getAttribute('href');
      });
      await userEvent.click(link('Acme'), { button });
      await expect.poll(() => hrefAtEvent).toBe('#acme');
    },
  );

  it('gets a destination with accented letters, percent-encoded', async () => {
    mount(linkHtml('Acme', '#café'));
    await userEvent.hover(link('Acme'));
    expect(link('Acme').getAttribute('href')).toBe('#caf%C3%A9');
  });

  it('covers a link added to the page later', async () => {
    const el = mount(linkHtml('Acme', '#acme'));
    el.insertAdjacentHTML('beforeend', linkHtml('Globex', '#globex'));
    await userEvent.hover(link('Globex'));
    expect(link('Globex').getAttribute('href')).toBe('#globex');
  });

  it('leaves a link without the attribute alone', async () => {
    mount(`<a href="#plain">Plain</a>`);
    await userEvent.hover(link('Plain'));
    expect(link('Plain').getAttribute('href')).toBe('#plain');
  });
});

describe('A touch screen user gets the real destination', () => {
  // The module has no touch listener: Pointer Events fire `pointerover` for a
  // finger too, before `pointerdown` and the click.
  it.runIf(canTapWithFinger)(
    'reveals it as the finger lands, before the press, so a long press gets it too',
    async () => {
      mount(linkHtml('Acme', '#acme'));
      // A long press opens the context menu with no click at all, so the
      // destination must be there as soon as the finger is down: before
      // `pointerdown`, which also comes before the focus a tap gives the link.
      let hrefAtPress: string | null = null;
      const onPress = () => (hrefAtPress = link('Acme').getAttribute('href'));
      document.addEventListener('pointerdown', onPress, { capture: true, once: true });

      await tapWithFinger('a[data-deferred-to]');

      await expect.poll(() => location.hash).toBe('#acme');
      expect(hrefAtPress).toBe('#acme');
    },
  );
});

describe('A destination that is not a web, mail or phone address is ignored', () => {
  it('keeps the fallback href for a javascript: destination', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mount(linkHtml('Acme', 'javascript:alert(1)', '/go/acme'));
    await userEvent.hover(link('Acme'));
    expect(link('Acme').getAttribute('href')).toBe('/go/acme');
  });

  it('keeps the fallback href for a malformed value, without throwing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mount(`<a href="/go/acme" data-deferred-to="%%%">Acme</a>`);
    await userEvent.hover(link('Acme'));
    expect(link('Acme').getAttribute('href')).toBe('/go/acme');
  });
});

describe('A developer learns that a destination is refused', () => {
  it('warns once per link, with the link, however often it is reached', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mount(`<a href="/go/acme" data-deferred-to="%%%">Acme</a>${linkHtml('Globex', '#globex')}`);
    await userEvent.hover(link('Acme'));
    await userEvent.hover(link('Globex'));
    await userEvent.hover(link('Acme'));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('data-deferred-to'), link('Acme'));
  });
});

describe('A link can use the xor encoding', () => {
  const xorLink = `<a href="#" data-deferred-to="${encode('#luxen', 'xor')}">Luxen</a>`;

  it('reveals a destination encoded with xor, detected from the value', async () => {
    mount(xorLink);
    await userEvent.hover(link('Luxen'));
    expect(link('Luxen').getAttribute('href')).toBe('#luxen');
    expect(link('Luxen').hasAttribute('data-deferred-to')).toBe(false);
  });

  it('reads the encoding of each link, so both kinds share a page', async () => {
    mount(`${linkHtml('Acme', '#acme')}${xorLink}`);
    await userEvent.hover(link('Acme'));
    await userEvent.hover(link('Luxen'));
    expect(link('Acme').getAttribute('href')).toBe('#acme');
    expect(link('Luxen').getAttribute('href')).toBe('#luxen');
  });
});

describe('A link is revealed wherever it sits', () => {
  it('reveals a link inside an SVG', async () => {
    mount(
      `<svg width="120" height="40"><a href="#" data-deferred-to="${encode('#logo')}" aria-label="Logo"><rect width="120" height="40" /></a></svg>`,
    );
    await userEvent.hover(link('Logo'));
    expect(link('Logo').getAttribute('href')).toBe('#logo');
  });

  it('reveals a link inside an open shadow root', async () => {
    const el = mount('<div id="shadow-host"></div>');
    const root = el.querySelector('#shadow-host')!.attachShadow({ mode: 'open' });
    root.innerHTML = linkHtml('Acme', '#acme');
    // A click, not a hover: the document sees the shadow host as the target of
    // either one, and a hover into a shadow root fails on CI's Firefox and WebKit.
    await userEvent.click(link('Acme'));
    expect(link('Acme').getAttribute('href')).toBe('#acme');
    await expect.poll(() => location.hash).toBe('#acme');
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('keeps every link a named link, before and after it is revealed (WCAG 4.1.2 / RGAA 7.1)', async () => {
      mount(linkHtml('Acme', '#acme'));
      expect(page.getByRole('link', { name: 'Acme', exact: true }).elements()).toHaveLength(1);
      await userEvent.hover(link('Acme'));
      expect(page.getByRole('link', { name: 'Acme', exact: true }).elements()).toHaveLength(1);
    });

    it('reveals the destination when assistive technology activates the link without focusing it (WCAG 4.1.2 / RGAA 7.1)', async () => {
      mount(linkHtml('Acme', '#acme'));
      // A screen reader in browse mode fires a bare `click` on the link, with
      // no pointer or focus event before it. `userEvent` always moves the
      // pointer first, so the platform's own `click()` is the faithful stand-in.
      link('Acme').click();
      expect(link('Acme').getAttribute('href')).toBe('#acme');
      // Firefox follows a fragment link from a script's click() a task later.
      await expect.poll(() => location.hash).toBe('#acme');
    });
  });

  describe('Keyboard interaction (APG link)', () => {
    it.skipIf(tabSkipsLinks)(
      'follows the real destination with Enter (WCAG 2.1.1 / RGAA 7.3)',
      async () => {
        mount(linkHtml('Acme', '#acme'));
        await tabInto(host);
        expect(document.activeElement).toBe(link('Acme'));
        await userEvent.keyboard('{Enter}');
        expect(location.hash).toBe('#acme');
      },
    );
  });

  describe('Focus management', () => {
    it.skipIf(tabSkipsLinks)(
      'keeps the links in the tab order and reveals each one on focus (WCAG 2.1.1 / RGAA 7.3)',
      async () => {
        mount(`${linkHtml('Acme', '#acme')}${linkHtml('Globex', '#globex')}`);
        await tabInto(host);
        expect(document.activeElement).toBe(link('Acme'));
        expect(link('Acme').getAttribute('href')).toBe('#acme');
        expect(link('Globex').getAttribute('href')).toBe('#');

        await userEvent.tab();
        expect(document.activeElement).toBe(link('Globex'));
        expect(link('Globex').getAttribute('href')).toBe('#globex');
      },
    );
  });
});
